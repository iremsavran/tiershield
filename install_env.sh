#!/bin/bash
set -e

source "$HOME/.cargo/env" || true
export PATH="$HOME/.cargo/bin:$PATH"

echo "=== 1. Rust version ==="
rustc --version
cargo --version

echo "=== 2. Installing Solana CLI ==="
if [ ! -f "$HOME/.local/share/solana/install/active_release/bin/solana" ]; then
    echo "Downloading Solana installer..."
    curl -sSfL "https://release.anza.xyz/v2.0.14/install" -o /tmp/solana_install.sh || curl -sSfL "https://release.solana.com/v1.18.26/install" -o /tmp/solana_install.sh
    bash /tmp/solana_install.sh
fi
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"

echo "=== 3. Installing Anchor CLI Binary ==="
if ! command -v anchor &> /dev/null; then
    echo "Downloading Anchor binary..."
    curl -sL https://github.com/otter-sec/anchor/releases/download/v0.30.1/anchor-v0.30.1-x86_64-unknown-linux-gnu.tar.gz -o /tmp/anchor.tar.gz
    tar -xzf /tmp/anchor.tar.gz -C /usr/local/bin
    chmod +x /usr/local/bin/anchor
fi

echo "=== 4. Installing Node.js & Tools ==="
if ! command -v node &> /dev/null; then
    echo "Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_20.x -o /tmp/nodesource_setup.sh
    bash /tmp/nodesource_setup.sh
    apt-get install -y nodejs
fi

echo "=== 5. Setting up Keypair ==="
mkdir -p ~/.config/solana
if [ ! -f ~/.config/solana/id.json ]; then
    solana-keygen new --no-bip39-passphrase --silent -o ~/.config/solana/id.json
fi

echo "=== 6. Versions Check ==="
rustc --version
solana --version
anchor --version
node -v
npm -v

echo "=== 7. Building Program ==="
cd /mnt/c/Users/irems/OneDrive/Desktop/tiershield/program
anchor build

echo "=== 8. Installing NPM test dependencies & Running Test ==="
npm install
anchor test
