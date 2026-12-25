# Dockerfile for standalone Lua application

FROM debian:12.5-slim

# Install Lua, LuaRocks, and build dependencies

RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    lua5.4 \
    liblua5.4-dev \
    luarocks \
    libssl-dev \
    m4 \
    build-essential && \
    update-alternatives --install /usr/bin/lua lua-interpreter /usr/bin/lua5.4 100 && \
    update-alternatives --set lua-interpreter /usr/bin/lua5.4 && \
    luarocks --lua-version=5.4 install luafilesystem && \
    luarocks --lua-version=5.4 install http && \
    luarocks --lua-version=5.4 install lua-cjson && \
    apt-get purge -y --auto-remove build-essential && \
    rm -rf /var/lib/apt/lists/*
	
WORKDIR /app

# Copy application source
COPY app.lua /app/


CMD ["lua5.4", "app.lua"]

