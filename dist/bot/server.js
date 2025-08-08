"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const node_telegram_bot_api_1 = __importDefault(require("node-telegram-bot-api"));
const cors_1 = __importDefault(require("cors"));
const utils_1 = require("./utils");
// Load environment variables
(0, utils_1.loadEnvironmentVariables)();
console.log('Starting bot server...');
// Add this section to serve the React app
const BUILD_PATH = path_1.default.join(__dirname, '../../build');
console.log('React build path:', BUILD_PATH);
const botToken = process.env.BOT_TOKEN;
console.log('Bot token loaded:', botToken ? 'YES' : 'NO');
if (!botToken) {
    throw new Error('BOT_TOKEN is not defined in environment variables');
}
const webAppUrl = process.env.REACT_APP_WEBAPP_URL;
if (!webAppUrl) {
    throw new Error('REACT_APP_WEBAPP_URL is not defined in environment variables');
}
// Get the bot server URL from environment
const botServerUrl = process.env.REACT_APP_TONCONSOLE_PROXY_URL;
if (!botServerUrl) {
    throw new Error('REACT_APP_TONCONSOLE_PROXY_URL is not defined in environment variables');
}
console.log('Config validated');
// Express server setup
const app = (0, express_1.default)();
// Serve static files from React build
app.use(express_1.default.static(BUILD_PATH));
// Configure CORS for local development
const corsOptions = {
    origin: [
        'http://localhost:3000',
        'https://wallet.tonkeeper.com',
        webAppUrl,
        'https://c.tonapi.io'
    ],
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Origin', 'Access-Control-Allow-Origin'],
    exposedHeaders: ['Access-Control-Allow-Origin']
};
app.use((0, cors_1.default)(corsOptions));
// Add CORS headers middleware
app.use((req, res, next) => {
    const allowedOrigins = [
        'http://localhost:3000',
        'https://wallet.tonkeeper.com',
        webAppUrl,
        'https://c.tonapi.io'
    ];
    // Allow requests from Tonkeeper and TonAPI
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Origin');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});
// Specific route for manifest file
app.get('/tonconnect-manifest.json', (req, res) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Content-Type', 'application/json');
    res.sendFile(path_1.default.join(BUILD_PATH, 'tonconnect-manifest.json'));
});
app.use(express_1.default.json());
// Add a health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});
// Initialize bot with polling for testing
const bot = new node_telegram_bot_api_1.default(botToken, {
    polling: {
        interval: 1000,
        autoStart: true,
        params: {
            timeout: 30
        }
    }
});
console.log('Bot initialized with polling');
// Command handlers
bot.onText(/\/start/, async (msg) => {
    try {
        const chatId = msg.chat.id;
        console.log('Handling /start command for chat:', chatId);
        await bot.sendMessage(chatId, 'Welcome to MoneyTree! 🌳\nGrow your tree and collect coins in this exciting game.', {
            reply_markup: {
                inline_keyboard: [[
                        {
                            text: '🎮 Play MoneyTree',
                            web_app: { url: webAppUrl }
                        }
                    ]]
            }
        });
        console.log('Start message sent successfully to chat:', chatId);
    }
    catch (error) {
        console.error('Error in /start command:', error);
    }
});
bot.onText(/\/help/, async (msg) => {
    try {
        const chatId = msg.chat.id;
        console.log('Handling /help command for chat:', chatId);
        await bot.sendMessage(chatId, 'Available commands:\n' +
            '/start - Start the game\n' +
            '/help - Show this help message\n' +
            '/stats - View your game statistics');
    }
    catch (error) {
        console.error('Error in /help command:', error);
    }
});
bot.onText(/\/stats/, async (msg) => {
    try {
        const chatId = msg.chat.id;
        console.log('Handling /stats command for chat:', chatId);
        await bot.sendMessage(chatId, 'Your game statistics:\n' +
            'Coming soon!');
    }
    catch (error) {
        console.error('Error in /stats command:', error);
    }
});
// Error handling
bot.on('error', (error) => {
    console.error('Bot error:', error);
    if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') {
        console.log('Connection error. Will retry automatically.');
    }
});
// Keep the process running
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
// Serve React app for all other routes
app.get('*', (req, res) => {
    res.sendFile(path_1.default.join(BUILD_PATH, 'index.html'));
});
const port = Number(process.env.BOT_SERVER_PORT) || 3005;
app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
