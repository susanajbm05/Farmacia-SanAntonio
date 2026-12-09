
import 'dotenv/config';
import mongoose from 'mongoose';
import Product from './models/Product.js';

// SEGURIDAD: primero se ejecuta en modo vista previa.
// No cambia a false hasta que revisemos el resultado.
const VISTA_PREVIA = false;

const inventorySource = 'inventario-manual-hojas-01-05';

// Número | Nombre | Categoría | Precio | Stock | Unidad | Vencimiento | Observación
const filas = `
11|Bunox leche de magnesia|Antidiarreico|48|3|bote|4/27|Verificar grafía de la marca.
12|Diarrexín cápsula x8|Antidiarreico|102|4|caja|1/28|Verificar grafía de la marca.
13|Vicks VapoRub tarro grande|Ungüento|140|3|tarro|9/27|
14|Vicks en lata caja x12|Ungüento|25|12|lata|11/27|
15|Venoclisis|Set de infusión desechable|14|50|venoclisis|31|Vencimiento anotado como 31, sin mes.
16|Extracto de hígado crudo|Vitamina|45|3|bote|6/28|
17|Vitamina E 400 mg x60|Vitamina|4|60|cápsula|2/29|
18|Astymin-3 suero IV|Vitamina|705|3|caja|5/27|
19|Omega 3 Pura cápsula x100|Vitamina|180|3|bote|11/28|
20|Magnesio + calcio perla x100|Vitamina|188|2|bote|2/29|
21|Ginseng y maca|Vitamina|180|2|bote|6/28|
22|Citrato de magnesio|Vitamina||3|bote|7/29|Precio sobreescrito. Confirmar importe.
23|Somazina inyección|Vitamina|884|2|caja|5/28|La presentación parece indicar 500. Confirmar concentración y unidad.
24|Mesygest inyección|Anticonceptivo|143|6|caja|4/31|Verificar grafía de la marca.
25|Orfaneflex ampolla inyección|Relajante muscular|81|4|ampolla|5/29|Verificar grafía de la marca.
26|Orfaneflex tableta x100|Relajante muscular|11|1|caja|7/29|Verificar grafía de la marca.
27|Nogestal inyección|Anticonceptivo|173|3|caja|7/27|Verificar grafía de la marca.
28|Fosalin spray nasal 25 ml|Spray nasal|162|3|spray|11/27|Verificar grafía de la marca.
29|Exam-G prueba de embarazo|Prueba de embarazo|27|12|caja|29|Vencimiento anotado como 29, sin mes. Verificar nombre.
30|Ultra Doceplex inyección|Vitamina y analgésico|143|6|caja|5/28|
31|Ulconin Tripac inyección|Vitamina|101|6|caja|1/29|Verificar nombre y presentación.
32|Dexa Fenaax inyección|Analgésico|102|3|caja|6/29|Verificar grafía de la marca.
33|Dexa Neurasin inyección|Antineurítico|147|3|caja|7/29|
34|Dolo Neurasin inyección|Analgésico|156|3|caja|1/28|
35|Diclo Neurazin inyección|Analgésico|147|3|caja|2/29|Verificar grafía de la marca.
36|Dex Doceplex inyección|Analgésico|162||caja|8/27|Cantidad sobreescrita. Confirmar número de cajas.
37|Dipirona ampolla x10|Analgésico|80|2|blíster|8/27|
38|Hioscina blíster x10 ampollas|Antiespasmódico|180|2|blíster|5/28|
39|Sertal compuesto inyección|Antiespasmódico|375|3|caja|11/27|
40|Andiluxn compuesta ampolla|Antiespasmódico|225|1|caja|2/30|Verificar grafía de la marca.
41|Dexkeprofeno x10 ampollas|Analgésico|225|3|caja|6/28|Verificar nombre en el empaque.
42|Amlodipino tableta|Antihipertensivo|90|2|caja|11/27|
43|Pulmogripe té|Antigripal|323|1|caja|2/27|
44|Dolo Vitamino inyección|Vitamina|117|3|tubo|5/28|Verificar grafía y unidad. En stock se lee tubos.
45|Dolo Vitamino tableta caja x50|Analgésico|5|1|caja|4/28|Confirmar marca y si el precio es por tableta.
46|Metronidazol óvulo|Óvulo|83|2|caja|2/29|En stock figura 2 cajas (10).
47|Clotrimazol 500 mg óvulo|Óvulo|187|2|caja|7/28|
48|Silvapex crema 30 g|Crema tópica|56|10|tubo|10/29|Verificar grafía de la marca.
49|Glibenclamida 5 mg tableta|Antidiabético|68|2|caja|1/28|
50|Venda elástica 6 x 5 yardas|Venda|38|6|rollo|2/29|
51|Venda elástica 4 x 5 yardas|Venda|30|6|rollo||Vencimiento en blanco en la hoja.
52|Diclo carminativo roll-on|Roll-on|117|3|roll-on|5/28|
53|Carminativo roll-on|Roll-on|93|3|roll-on|1/28|
54|Metformina x100 tabletas|Antidiabético|120|2|caja|3/29|Confirmar concentración. La anotación parece decir 805 mg.
55|Furosemida ANH tableta|Diurético|68|3|caja|12/28|Verificar el sufijo ANH.
56|Lidocaína 2% IM/IV|Anestésico|75|2|bote|12/27|
57|Hioscina tableta|Antiespasmódico|872|1|caja|7/27|Confirmar contenido de la caja.
58|Suplefer cápsula|Vitamina|353|3|caja|10/27|
59|Metocarbamol|Relajante muscular|270|1|caja|4/30|En stock figura 1 caja (100).
60|Diclosona inyección|Analgésico|174|6|caja|5/28|
61|Vitaminas neurótropas|Vitamina|60|6|caja|10/27|
62|Tiocolchicósido compuesto tableta|Analgésico|390|1|caja|4/28|Verificar nombre en el empaque.
64|Andidura inyección|Antiinflamatorio|1125|1|caja|4/28|Verificar grafía. En stock figura 1 caja (100).
65|Noxpirin té PM|Té|276|1|caja|7/27|
66|Cikalma gotas fiebre|Analgésico|98|2|bote|6/28|
67|Nostila spray|Spray nasal|96|4|spray|2/29|Verificar grafía de la marca.
68|Coldex-AD jarabe|Jarabe||2||2/29|Precio sobreescrito. Comparar presentación con la fila 92.
69|Nasaken spray|Spray|143|3||2/28|Verificar grafía de la marca.
70|Dolo Neurobion|Vitamina|443|12||4/27|
71|Neurobion|Vitamina|435|12||2/28|
72|Ferrum 16 tabletas|Vitamina|218|3||10/28|Verificar nombre y presentación.
73|Gripluss cápsula|Antigripal|300|1||10/27|Verificar grafía de la marca.
74|Gripex Plus|Antigripal|312|1|caja|3/29|
75|Arginine Forte|Vitamina|420|3|caja|11/28|
76|Pressar D 50/25|Antihipertensivo|413|6|caja|29/5|Confirmar orden de mes y año y concentración.
77|Pressar tableta|Antihipertensivo|375|3|caja|5/29|Confirmar concentración. La anotación parece decir 500 mg.
78|Suero Anselmo|Hidratación|303|2|caja|6/29|Verificar nombre en el empaque.
79|Adolex jarabe|Analgésico|115|5|jarabe|2/28|
80|Fri spray nasal|Spray nasal||1|caja|4/30|Precio sobreescrito. Verificar precio y grafía.
81|Dolartril jarabe|Antipirético|188|3|jarabe|6/27|
82|Algodón|Algodón|120|1|rollo|2030|La hoja indica solo el año.
83|Acetaminofén MK|Antipirético||2|caja|6/27|Precio sobreescrito. Comparar presentación con la fila 85.
84|Dolo Febril|Antipirético|150|3|caja|3/27|
85|Acetaminofén MK|Antipirético|128|3|caja|3/28|Comparar presentación con la fila 83.
86|Ultra Doceplex Mega Man|Vitamina|398|2|caja|8/27|
87|Ultra Doceplex Mega Mujer|Vitamina|398|2|caja|8/27|Verificar nombre completo de esta presentación.
88|Ultra Doceplex bebible|Vitamina|24|2|caja|8/29|
89|Cikalma Ibu 100 ml|Analgésico|143|4|frasco|5/27|
90|Flamydol|Analgésico|345|3||1/29|
91|Viropulmin|Antitusivo|83|4||3/29|
92|Coldex-AD jarabe|Jarabe|102|4||5/29|Comparar presentación con la fila 68.
93|Suplefer jarabe|Vitamina|218|2||10/27|
94|Gammamineral|Vitamina|248|3||5/28|Verificar grafía de la marca.
95|Biovit multivitamínico|Vitamina|68|6||7/97|Confirmar año. La anotación parece decir 97.
96|Amlodipino tableta|Antihipertensivo|150|1||10/28|Verificar presentación y comparar con la fila 42.
97|Gammacort jarabe|Antialérgico|297|3||11/27|
`.trim();

function convertirVencimiento(valor) {
  const coincidencia = /^(0?[1-9]|1[0-2])\/(2[0-9]|3[0-9])$/.exec(valor);

  if (!coincidencia) return undefined;

  const mes = Number(coincidencia[1]);
  const anio = 2000 + Number(coincidencia[2]);

  // Se guarda el último día del mes de vencimiento.
  return new Date(Date.UTC(anio, mes, 0, 12));
}

const productos = filas.split('\n').map((fila) => {
  const [
    numero,
    nombre,
    categoria,
    precio,
    cantidad,
    unidad,
    vencimiento,
    observacion
  ] = fila.split('|');

  const precioNumero = precio === '' ? null : Number(precio);
  const stockNumero = cantidad === '' ? null : Number(cantidad);
  const fechaOriginal = vencimiento || '';

  return {
    numeroInventario: Number(numero),
    name: nombre,
    category: categoria,
    price: precioNumero,
    stock: stockNumero,
    stockUnit: unidad || '',
    originalExpiration: fechaOriginal,
    expiresAt: convertirVencimiento(fechaOriginal),
    inventoryNote: observacion || '',
  };
});

// No se insertan registros incompletos porque price y stock
// son campos obligatorios en el modelo Product.
const pendientes = productos.filter(
  (p) => p.price === null || p.stock === null
);

const listos = productos.filter(
  (p) => p.price !== null && p.stock !== null
);

async function main() {
  console.log('\n========== RESUMEN DEL INVENTARIO ==========');
  console.log('Total de registros:', productos.length);
  console.log('Listos para importar:', listos.length);
  console.log('Pendientes de completar:', pendientes.length);

  console.log('\n========== REGISTROS PENDIENTES ==========');
  console.table(
    pendientes.map((p) => ({
      numero: p.numeroInventario,
      nombre: p.name,
      precio: p.price ?? 'FALTA',
      stock: p.stock ?? 'FALTA',
    }))
  );

  console.log('\n========== VENCIMIENTOS NO CONVERTIDOS ==========');
  console.table(
    productos
      .filter((p) => p.originalExpiration && !p.expiresAt)
      .map((p) => ({
        numero: p.numeroInventario,
        nombre: p.name,
        vencimientoOriginal: p.originalExpiration,
      }))
  );

  if (VISTA_PREVIA) {
    console.log('\nMODO VISTA PREVIA: no se insertó ni modificó ningún producto.');
    return;
  }

  if (!process.env.MONGO_URI) {
    throw new Error('No se encontró MONGO_URI en el archivo .env');
  }

  await mongoose.connect(process.env.MONGO_URI);

  const operaciones = listos.map((p) => ({
    updateOne: {
      filter: {
        inventorySource,
        inventoryNumber: p.numeroInventario,
      },
      update: {
        $setOnInsert: {
          name: p.name,
          category: p.category,
          price: p.price,
          stock: p.stock,
          minStock: 5,
          stockUnit: p.stockUnit,
          originalExpiration: p.originalExpiration,
          ...(p.expiresAt ? { expiresAt: p.expiresAt } : {}),
          inventoryNumber: p.numeroInventario,
          inventorySource,
          inventoryNote: p.inventoryNote,
          active: true,
        },
      },
      upsert: true,
    },
  }));

  try {
    const resultado = await Product.bulkWrite(operaciones, {
      ordered: false,
    });

    console.log('\n========== RESULTADO DE IMPORTACIÓN ==========');
    console.log('Registros procesados:', listos.length);
    console.log('Productos insertados:', resultado.upsertedCount);
    console.log('Productos que ya existían:', resultado.matchedCount);
    console.log('Pendientes excluidos:', pendientes.length);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(async (error) => {
  console.error('Error durante la importación:', error.message);

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  process.exitCode = 1;
});
