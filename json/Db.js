// Camada de banco de dados: Supabase (Postgres + Storage para as fotos).
// Todas as funções são assíncronas: use await ao chamá-las.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { createClient } = require('@supabase/supabase-js');

const { SUPABASE_URL, SUPABASE_SERVICE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('Faltam SUPABASE_URL e/ou SUPABASE_SERVICE_KEY no arquivo json/.env (veja o .env.example).');
  process.exit(1);
}

const BUCKET = process.env.SUPABASE_BUCKET || 'fotos';
const RAIO_FOCO_M = 100; // relatos a até 100 m entram no mesmo foco...
const JANELA_HORAS = 24; // ...se o último relato do foco chegou há no máximo 24 h
const EXT_POR_MIME = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});

// ---------- utilidades ----------
function checar({ data, error }) {
  if (error) throw new Error(error.message || String(error));
  return data;
}

async function contar(tabela, filtro) {
  let q = supabase.from(tabela).select('id', { count: 'exact', head: true });
  if (filtro) q = filtro(q);
  const { count, error } = await q;
  if (error) throw new Error(error.message);
  return count || 0;
}

function distanciaM(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function urlDaFoto(arquivo) {
  if (!arquivo) return null;
  return supabase.storage.from(BUCKET).getPublicUrl(arquivo).data.publicUrl;
}

function formatarRelato(r) {
  return {
    id: r.id,
    foco_id: r.foco_id,
    tipo: r.tipo,
    descricao: r.descricao,
    local_nome: r.local_nome,
    origem_local: r.origem_local,
    latitude: r.latitude,
    longitude: r.longitude,
    foto_url: urlDaFoto(r.foto_arquivo),
    criado_em: r.criado_em,
  };
}

function formatarFoco(f) {
  const relatos = (f.relatos || [])
    .slice()
    .sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em))
    .map(formatarRelato);
  return {
    id: f.id,
    latitude: f.latitude,
    longitude: f.longitude,
    local_nome: f.local_nome,
    criado_em: f.criado_em,
    atualizado_em: f.atualizado_em,
    total_alertas: relatos.length,
    relatos,
  };
}

// Filtro opcional por região (?lat=&lng=&raio_km=): devolve só os itens dentro do raio,
// do mais perto ao mais longe, com o campo distancia_km.
function filtrarPorRaio(lista, { lat, lng, raioKm } = {}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return lista;
  return lista
    .map((item) => ({
      ...item,
      distancia_km: Math.round(distanciaM(lat, lng, item.latitude, item.longitude) / 10) / 100,
    }))
    .filter((item) => item.distancia_km <= (raioKm || 10))
    .sort((a, b) => a.distancia_km - b.distancia_km);
}

// ---------- gravar ----------
async function acharOuCriarFoco(latitude, longitude, localNome) {
  const dLat = RAIO_FOCO_M / 111320;
  const cos = Math.max(Math.cos((latitude * Math.PI) / 180), 0.01);
  const dLng = dLat / cos;

  const desde = new Date(Date.now() - JANELA_HORAS * 3600 * 1000).toISOString();

  // busca só os focos da vizinhança (ativos nas últimas JANELA_HORAS) e escolhe o mais próximo
  const vizinhos = checar(
    await supabase
      .from('focos')
      .select('*')
      .gte('latitude', latitude - dLat)
      .lte('latitude', latitude + dLat)
      .gte('longitude', longitude - dLng)
      .lte('longitude', longitude + dLng)
      .gte('atualizado_em', desde)
  );

  let melhor = null;
  let melhorDist = Infinity;
  for (const f of vizinhos) {
    const d = distanciaM(latitude, longitude, f.latitude, f.longitude);
    if (d <= RAIO_FOCO_M && d < melhorDist) {
      melhor = f;
      melhorDist = d;
    }
  }
  if (melhor) return { foco: melhor, novo: false };

  const criado = checar(
    await supabase
      .from('focos')
      .insert({ latitude, longitude, local_nome: localNome })
      .select()
      .single()
  );
  return { foco: criado, novo: true };
}

// dados.foto = { buffer, mimetype } ou null
// A foto é salva como  foco-<id>/relato-<id>.<ext>  (fácil de achar no Storage).
async function registrarRelato(dados) {
  const { foco, novo } = await acharOuCriarFoco(dados.latitude, dados.longitude, dados.local_nome);
  let relato = null;
  let fotoArquivo = null;

  try {
    relato = checar(
      await supabase
        .from('relatos')
        .insert({
          foco_id: foco.id,
          tipo: dados.tipo,
          descricao: dados.descricao,
          local_nome: dados.local_nome,
          origem_local: dados.origem_local,
          latitude: dados.latitude,
          longitude: dados.longitude,
        })
        .select()
        .single()
    );

    if (dados.foto) {
      fotoArquivo = `foco-${foco.id}/relato-${relato.id}${EXT_POR_MIME[dados.foto.mimetype]}`;
      checar(
        await supabase.storage
          .from(BUCKET)
          .upload(fotoArquivo, dados.foto.buffer, { contentType: dados.foto.mimetype })
      );
      checar(
        await supabase
          .from('relatos')
          .update({ foto_arquivo: fotoArquivo, foto_mime: dados.foto.mimetype })
          .eq('id', relato.id)
      );
    }

    if (!novo) {
      checar(
        await supabase
          .from('focos')
          .update({ atualizado_em: new Date().toISOString() })
          .eq('id', foco.id)
      );
    }

    const total = await contar('relatos', (q) => q.eq('foco_id', foco.id));
    return { id: relato.id, foco_id: foco.id, novo_foco: novo, total_alertas: total };
  } catch (err) {
    // desfaz o que já foi gravado: não deixa foto órfã nem relato/foco pela metade
    if (fotoArquivo) await supabase.storage.from(BUCKET).remove([fotoArquivo]);
    if (relato) await supabase.from('relatos').delete().eq('id', relato.id);
    if (novo) await supabase.from('focos').delete().eq('id', foco.id);
    throw err;
  }
}

// ---------- consultar ----------
async function listarFocos(params = {}) {
  const data = checar(
    await supabase
      .from('focos')
      .select('*, relatos(*)')
      .order('atualizado_em', { ascending: false })
  );
  return filtrarPorRaio(data.map(formatarFoco), params);
}

async function buscarFoco(id) {
  if (!Number.isInteger(id)) return null;
  const data = checar(
    await supabase.from('focos').select('*, relatos(*)').eq('id', id).maybeSingle()
  );
  return data ? formatarFoco(data) : null;
}

async function listarRelatos(params = {}) {
  const data = checar(
    await supabase.from('relatos').select('*').order('criado_em', { ascending: false })
  );
  return filtrarPorRaio(data.map(formatarRelato), params);
}

// ---------- apagar (usado pelo Gerenciar.js) ----------
async function idsDoFoco(id) {
  const data = checar(await supabase.from('relatos').select('id').eq('foco_id', id));
  return data.map((r) => r.id);
}

async function idsPorDescricao(texto) {
  const exato = texto.replace(/[\\%_]/g, '\\$&'); // % e _ valem como letras comuns
  const data = checar(await supabase.from('relatos').select('id').ilike('descricao', exato));
  return data.map((r) => r.id);
}

// Apaga os relatos (e as fotos deles); focos que ficarem vazios também são apagados.
async function apagarRelatos(ids) {
  const vazio = { relatos: 0, focos: 0, fotos: 0 };
  if (!ids || !ids.length) return vazio;

  const relatos = checar(
    await supabase.from('relatos').select('id, foco_id, foto_arquivo').in('id', ids)
  );
  if (!relatos.length) return vazio;

  const fotos = relatos.map((r) => r.foto_arquivo).filter(Boolean);
  if (fotos.length) checar(await supabase.storage.from(BUCKET).remove(fotos));

  checar(await supabase.from('relatos').delete().in('id', relatos.map((r) => r.id)));

  const focoIds = [...new Set(relatos.map((r) => r.foco_id))];
  const restantes = checar(
    await supabase.from('relatos').select('foco_id').in('foco_id', focoIds)
  );
  const comRelato = new Set(restantes.map((r) => r.foco_id));
  const vazios = focoIds.filter((id) => !comRelato.has(id));
  if (vazios.length) checar(await supabase.from('focos').delete().in('id', vazios));

  return { relatos: relatos.length, focos: vazios.length, fotos: fotos.length };
}

// Lista todos os arquivos do bucket, entrando nas pastas foco-<id>/
async function listarArquivos(prefixo = '') {
  const arquivos = [];
  let offset = 0;
  while (true) {
    const lista = checar(
      await supabase.storage.from(BUCKET).list(prefixo, { limit: 100, offset })
    );
    if (!lista.length) break;
    for (const item of lista) {
      const caminho = prefixo ? `${prefixo}/${item.name}` : item.name;
      if (item.id) arquivos.push(caminho); // arquivo
      else arquivos.push(...(await listarArquivos(caminho))); // pasta
    }
    if (lista.length < 100) break;
    offset += 100;
  }
  return arquivos;
}

async function apagarTudo() {
  const totalRelatos = await contar('relatos');
  const totalFocos = await contar('focos');

  const arquivos = await listarArquivos();
  for (let i = 0; i < arquivos.length; i += 100) {
    checar(await supabase.storage.from(BUCKET).remove(arquivos.slice(i, i + 100)));
  }

  checar(await supabase.from('relatos').delete().gt('id', 0));
  checar(await supabase.from('focos').delete().gt('id', 0));

  return { relatos: totalRelatos, focos: totalFocos, fotos: arquivos.length };
}

module.exports = {
  supabase,
  BUCKET,
  RAIO_FOCO_M,
  EXT_POR_MIME,
  registrarRelato,
  listarFocos,
  buscarFoco,
  listarRelatos,
  idsDoFoco,
  idsPorDescricao,
  apagarRelatos,
  apagarTudo,
};