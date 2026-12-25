#!/bin/bash

# 1. Run api-extractor
npx api-extractor run --local --verbose
node pre-process.js

# Remove everything under ../en/Reference/TypeScript API before doing step 2
rm -rf ../en/Reference/TypeScript\ API/*
mkdir -p ../en/Reference/TypeScript\ API

# 2. Run api-documenter and ensure it finishes before proceeding
npx api-documenter generate --output ../en/Reference/TypeScript\ API && \

# 3. Run post-process.js with Node.js
node post-process.js

# 4. Rename the index page
mv ../en/Reference/TypeScript\ API/md ../en/Reference/TypeScript\ API/index.md
