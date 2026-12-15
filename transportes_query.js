db.transportes.find({})

// ¿Cómo salgo del aeropuerto?
db.transportes.find(
  { linea_nombre: { $regex: /AEROPUERTO/i } },
  { _id: 0, linea_abreviatura: 1, linea_nombre: 1, linea_zona: 1 }
).sort({ linea_id: 1 })

// ¿Y si llego de noche?
db.transportes.find(
  { linea_nombre: /NOC/ },
  { _id: 0, linea_id: 1, linea_nombre: 1, zona_grupo: 1 }
).sort({ linea_id: 1 })

// Líneas de transporte no regulares (ni guagua ni tranvía)
db.transportes.aggregate([
  { $match: { $or: [
      { linea_zona: { $in: ['PRUEBAS', 'TRAYECTOS VACÍOS', 'TAXI', 'PARKING'] } },
      { linea_nombre: { $regex: /ten\+Movil/i } }
  ] } },
  { $group: { _id: '$linea_zona', registros: { $sum: 1 }, lineas: { $push: '$linea_id' } } },
  { $sort: { _id: 1 } }
])

db.transportes.countDocuments({ $or: [
  { linea_zona: { $in: ['PRUEBAS', 'TRAYECTOS VACÍOS', 'TAXI', 'PARKING'] } },
  { linea_nombre: { $regex: /ten\+Movil/i } }
] })

// Marcar líneas reales
// 1) Todas las líneas empiezan como reales
db.transportes.updateMany({}, { $set: { es_linea_real: true } })

// 2) El ruido detectado en la consulta 3 se marca como no real
db.transportes.updateMany(
  { $or: [
      { linea_zona: { $in: ['PRUEBAS', 'TRAYECTOS VACÍOS', 'TAXI', 'PARKING'] } },
      { linea_nombre: { $regex: /ten\+Movil/i } }
  ] },
  { $set: { es_linea_real: false } }
)

// 3) Las líneas con linea_zona a null pasan a 'SIN ASIGNAR'
db.transportes.updateMany(
  { linea_zona: null },
  { $set: { linea_zona: 'SIN ASIGNAR' } }
)

// Comprobación
db.transportes.countDocuments({ es_linea_real: true })

// Radiografía por zonas
db.transportes.aggregate([
  { $match: { es_linea_real: true } },
  { $group: {
      _id: '$zona_grupo',
      lineas: { $sum: 1 },
      // Cuenta solo las líneas sin número comercial
      sin_abreviatura: { $sum: { $cond: [ { $eq: ['$linea_abreviatura', null] }, 1, 0 ] } },
      subzonas: { $addToSet: '$linea_zona' },
      gestion: { $addToSet: '$linea_grupo_tipologia' }
  } },
  { $project: {
      _id: 0,
      zona: '$_id',
      lineas: 1,
      sin_abreviatura: 1,
      num_subzonas: { $size: '$subzonas' },
      subzonas: 1,
      gestion: 1
  } },
  { $sort: { lineas: -1 } }
])

// ¿Dónde se concentran las líneas?
db.transportes.aggregate([
  { $match: { es_linea_real: true } },
  // Para cada línea, qué lugares aparecen en su nombre
  { $project: {
      lugares: { $filter: {
        input: [
          { lugar: 'Santa Cruz',        re: 'SANTA CRUZ|S/C' },
          { lugar: 'La Laguna',         re: 'LAGUNA' },
          { lugar: 'Puerto de la Cruz', re: 'PUERTO (DE LA )?CRUZ|PTO\\. (DE LA +)?CRUZ' },
          { lugar: 'Los Cristianos',    re: 'CRISTIA' },
          { lugar: 'Costa Adeje',       re: 'COSTA ADEJE' },
          { lugar: 'La Orotava',        re: 'OROTAVA' },
          { lugar: 'Icod',              re: 'ICOD' },
          { lugar: 'Granadilla',        re: 'GRANADILLA' },
          { lugar: 'Buenavista',        re: 'BUENAVISTA' },
          { lugar: 'Aeropuertos',       re: 'AEROPUERTO' }
        ],
        cond: { $regexMatch: { input: '$linea_nombre', regex: '$$this.re', options: 'i' } }
      } }
  } },
  // Una fila por cada lugar mencionado
  { $unwind: '$lugares' },
  { $group: { _id: '$lugares.lugar', lineas: { $sum: 1 } } },
  { $sort: { lineas: -1, _id: 1 } }
])