var WFS_URL = "https://terrabrasilis.dpi.inpe.br/queimadas/geoserver/dados_abertos/ows";
var CAMADA = "dados_abertos:focos_48h_br_todosats";
var RAIO_KM = 5;
var BBOX_PADRAO = [-47.295277, -23.125570, -46.717627, -22.684889]; // Campinas

function bboxDaPosicao(pos, raioKm) {
    var dLat = raioKm / 111.32;
    var dLon = raioKm / (111.32 * Math.cos(pos.lat * Math.PI / 180));
    return [pos.lng - dLon, pos.lat - dLat, pos.lng + dLon, pos.lat + dLat];
}

function montarUrl(bbox) {
    var params = new URLSearchParams({
        service: "WFS",
        version: "1.0.0",
        request: "GetFeature",
        typeName: CAMADA,
        outputFormat: "application/json",
        maxFeatures: "500",
        bbox: bbox.join(",") + ",EPSG:4326"
    });
    return WFS_URL + "?" + params.toString();
}

function buscarFocos(pos) {
    var bbox = pos ? bboxDaPosicao(pos, RAIO_KM) : BBOX_PADRAO;
    return fetch(montarUrl(bbox))
        .then(function (resposta) {
            if (!resposta.ok) throw new Error("Erro na resposta INPE " + resposta.status);
            return resposta.json();
        })
        .then(function (geojson) { return geojson.features; });
}

function buscarRelatos(pos) {
    var url = "/api/focos";
    if (pos) {
        url += "?lat=" + pos.lat + "&lng=" + pos.lng + "&raio_km=" + RAIO_KM;
    }
    return fetch(url).then(function (resposta) {
        if (!resposta.ok) throw new Error("Erro na resposta /api/focos " + resposta.status);
        return resposta.json();
    });
}