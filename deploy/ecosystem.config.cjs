module.exports = {
  apps: [
    {
      name: "ai-presence-architect",
      script: "src/server.js",
      cwd: "/home/ubuntu/ai-agent",
      instances: 1,
      exec_mode: "fork",
      watch: false,
      env: {
        NODE_ENV: "production",
      },
      max_memory_restart: "300M",
      error_file: "./logs/error.log",
      out_file: "./logs/out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
    },
  ],
};
