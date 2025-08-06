module.exports = {
	apps: [
		{
			name: "tg-notify-service",
			script: "dist/index.js",
			instances: 1,
			autorestart: true,
			watch: false,
			max_memory_restart: "512M",
			env: {
				NODE_ENV: "production",
				API_PORT: process.env.API_PORT || 3000,
				BOT_TOKEN: process.env.BOT_TOKEN,
				ADMIN_TELEGRAM_ID: process.env.ADMIN_TELEGRAM_ID,
				TOKEN_LIFETIME_MS: process.env.TOKEN_LIFETIME_MS || 86400000,
			},
			error_file: "./logs/err.log",
			out_file: "./logs/out.log",
			log_file: "./logs/combined.log",
			time: true,
			kill_timeout: 5000,
			restart_delay: 4000,
			max_restarts: 10,
			min_uptime: "10s",
		},
	],
};
