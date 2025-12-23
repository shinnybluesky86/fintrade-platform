#!/bin/bash

echo "Fixing build issues..."

# Install correct Tailwind PostCSS plugin
bun add --dev @tailwindcss/postcss

# Update postcss.config.js
cat > postcss.config.js << 'POSTCSS_EOF'
export default {
  plugins: {
    '@tailwindcss/postcss': {},
    autoprefixer: {},
  },
}
POSTCSS_EOF

# Remove NODE_ENV from .env
sed -i '/NODE_ENV=/d' .env

echo "Build issues fixed!"
