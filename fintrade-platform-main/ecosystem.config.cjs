module.exports = {
  apps: [
    {
      name: 'user-backend',
      script: 'index.ts',
      cwd: '/root/fintrade-platform/fintrade-platform-main/backend',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
        TWELVE_KEY: '859db1e6449e44bf9350cbec6c05e108',
        POLYGON_KEY: 'YOUR_POLYGON_API_KEY_HERE'
      }
    },
    {
      name: 'admin-backend',
      script: 'index.ts',
      cwd: '/root/fintrade-platform/fintrade-platform-main/backend-admin',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 5001
      }
    }
  ]
};

