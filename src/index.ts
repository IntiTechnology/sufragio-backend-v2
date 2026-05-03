import express, { Request, Response } from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import helmet from 'helmet';

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(helmet()); // Seguridad básica (cabeceras HTTP seguras)
app.use(cors());   // Permite que un frontend se conecte sin problemas de CORS
app.use(express.json());

// Usar __dirname es más seguro en Vercel para ubicar la carpeta 'data' en produccion temporalmente
const JSON_FILE_PATH = path.join(__dirname, '..', 'data', 'db.json');
let db: Record<string, any> = {};

// Cargar la base de datos completa en memoria RAM al arrancar el servidor
try {
    if (fs.existsSync(JSON_FILE_PATH)) {
        console.log('⏳ Cargando base de datos en memoria (puede tomar unos segundos)...');
        const rawData = fs.readFileSync(JSON_FILE_PATH, 'utf-8');
        db = JSON.parse(rawData);
        console.log(`✅ Base de datos cargada correctamente. Total ciudadanos: ${Object.keys(db).length}`);
    } else {
        console.warn('⚠️  ATENCIÓN: Archivo db.json no encontrado. Ejecuta "npm run convert" primero para generar la data.');
    }
} catch (error) {
    console.error('❌ Error crítico cargando la base de datos JSON:', error);
}

// Endpoint principal para consultar votación
app.get('/personByDni/:dni', (req: Request, res: Response) => {
    const { dni } = req.params;

    // Validación básica
    if (!dni || dni.length < 8) {
        return res.status(400).json({ 
            success: false, 
            message: 'DNI inválido. Debe tener al menos 8 dígitos.' 
        });
    }

    // Búsqueda instantánea en memoria O(1)
    const data = db[dni];

    if (data) {
        return res.status(200).json({
            dni,
            fatherSurname: data.fatherSurname,
            motherSurname: data.motherSurname,
            firstName: data.firstName,
            table: data.table,
            miembroDeMesa: data.miembroDeMesa,
            voteIn: data.voteIn,
            numeroDeMesa: data.numeroDeMesa
        });
    } else {
        // Para seguridad de datos falsos / evitar revelar información personal no existente
        // Devolveremos un null como espera el frontend
        return res.status(200).json(null);
    }
});

// Endpoint de verificación / Health check
app.get('/', (req, res) => {
    res.send('API Sufragio Backend 2026 Ejecutándose Correctamente 🗳️');
});

// Para Vercel: en lugar de hacer app.listen(), Vercel necesita que exportemos la app
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`🚀 Servidor en desarrollo ejecutándose en http://localhost:${PORT}`);
    });
}

// Exportamos la app para que Vercel la levante como función Serverless
export default app;
