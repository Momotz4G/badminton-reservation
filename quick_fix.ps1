# Quick Config Update Script - Avoids full rebuild if possible (but environment changes usually need recreation)

# 1. Upload Updated Docker Compose
Write-Host "Updating Config..."
scp -P 3207 docker-compose.yml ubuntu@157.66.54.166:~/badminton-app/

# 2. Restart Containers (Should pick up new env vars without full image rebuild)
Write-Host "Restarting with new config..."
ssh -p 3207 ubuntu@157.66.54.166 "cd ~/badminton-app && sudo docker compose down && sudo docker compose up -d"

Write-Host "Done! Check logs again."
