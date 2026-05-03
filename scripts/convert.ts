import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';

// Archivos de origen y destino
const CSV_FILE_PATH = path.join(process.cwd(), 'data', 'padron.csv');
const JSON_FILE_PATH = path.join(process.cwd(), 'data', 'db.json');

// La estructura de lo que guardaremos en la memoria por cada DNI
interface Votante {
    fatherSurname: string;
    motherSurname: string;
    firstName: string;
    table: string;
    miembroDeMesa: string;
    voteIn: string;
    numeroDeMesa: string;
}

const db: Record<string, Votante> = {};

console.log('🔄 Iniciando conversión de CSV a JSON...');

// Verificar que existe el archivo origen
if (!fs.existsSync(CSV_FILE_PATH)) {
    console.error(`❌ No se encontró el archivo: ${CSV_FILE_PATH}`);
    console.error('Asegúrate de exportar tu Excel como "padron.csv" y colocarlo en la carpeta "data".');
    process.exit(1);
}

// Empezar a leer en Streaming para no colapsar la memoria con 100k registros al procesar
fs.createReadStream(CSV_FILE_PATH)
    // NOTA: Si tu CSV está separado por punto y coma, cambia la línea de abajo por: csv({ separator: ';' })
    .pipe(csv({ separator: ',' })) 
    .on('data', (row) => {
        // Los encabezados pueden cambiar, asegúrate que coincidan con tu Excel
        // En Excel deberías tener columnas llamadas: DNI, LOCAL, DIRECCION, MESA
        
        // El .trim() elimina espacios en blanco inútiles al inicio y al final
        const dni = row['DNI']?.trim();
        
        if (dni) {
            db[dni] = {
                fatherSurname: row['PATERNO']?.trim() || '',
                motherSurname: row['MATERNO']?.trim() || '',
                firstName: row['NOMBRES']?.trim() || '',
                table: row['MESA']?.trim() || '',
                miembroDeMesa: row['MIEMBRO DE MESA']?.trim() || '',
                voteIn: row['SALA']?.trim() || '',
                numeroDeMesa: row['NUMERO DE MESA']?.trim() || ''
            };
        }
    })
    .on('end', () => {
        // Guardamos todo en disco una vez que termina de procesar el archivo CSV
        console.log('⏳ Procesamiento completado, guardando archivo JSON (sin minificar para ahorrar bytes)...');
        
        // Escribimos a db.json. Usamos null y 0 para no gastar espacio en saltos de linea (queda todo en 1 bloque)
        fs.writeFileSync(JSON_FILE_PATH, JSON.stringify(db, null, 0)); 
        
        const totalRegistros = Object.keys(db).length;
        console.log(`✅ ¡Conversión exitosa!`);
        console.log(`📊 Se procesaron ${totalRegistros} ciudadanos.`);
        console.log(`💾 Base de datos ultra rápida lista en: ${JSON_FILE_PATH}`);
    })
    .on('error', (err) => {
        console.error('❌ Error durante la conversión del archivo CSV:', err);
    });
