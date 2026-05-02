#!/bin/bash

# Diamond Selector - Daily Sync Script
# This script should be run every day at 11:59 PM
# Example Cron: 59 23 * * * /path/to/daily-sync.sh

echo "Starting Diamond Sync: $(date)"

# Get the directory of the script
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR/.."

# Run the VDB sync script
node scripts/sync-vdb.js

echo "Diamond Sync Completed: $(date)"
