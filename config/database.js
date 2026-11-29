require('dotenv').config();

const mysql = require('mysql2/promise');

const conexao = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    charset: 'utf8mb4',
    dateStrings: true, // datas chegam como texto "AAAA-MM-DD", sem mudar de fuso
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = conexao;
