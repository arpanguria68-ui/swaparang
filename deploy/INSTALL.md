# Install Swaparang on your own server

For the person who looks after your company's servers. You need to be comfortable with a Linux command
line. Plan about two hours, most of it downloads.

After this, personal details are swapped for stand-ins on your server, before anything goes to an AI service.

## 1. What you need

| | Smallest | Better |
|---|---|---|
| Server | 4 CPU cores, 16 GB memory, 60 GB free disk | 8 cores, 32 GB, 100 GB |
| System | Ubuntu 22.04 or 24.04, x86 or ARM64 | a server used for nothing else |
| Address | a name such as `swaparang.example.com` that points to the server | |
| Ports | 80 and 443 open to your users | SSH open to your office only |
| AI service | an API key of your own (OpenAI, Anthropic, OpenRouter, ...) | a paid plan, and a second service as backup |

The server needs internet access for the install and to reach your AI service. Nobody outside needs to
reach the server, except that a public certificate needs port 80 open to the internet. For a private
network see [Private network](#private-network).

With 16 GB of memory, also do this in step 3: `OLLAMA_MEMORY=10g`.

## 2. Install

```bash
sudo apt-get update && sudo apt-get install -y git
git clone https://github.com/arpanguria68-ui/swaparang.git
cd swaparang/deploy/oracle
sudo bash setup.sh swaparang.example.com you@example.com
```

The folder is called `oracle` for historical reasons; it works on any Ubuntu server. The script installs
Docker, opens ports 80 and 443 in the server's own firewall, makes fresh secrets, builds the app and
downloads the small checking models (about 7.6 GB, plus several GB of programs). If your cloud provider has
a firewall of its own, open ports 80 and 443 there too.

It prints the first admin password **once**. Put it in your password manager.

Docker already installed, and you look after the firewall yourself? Run this instead:

```bash
SKIP_INSTALL=1 bash setup.sh swaparang.example.com you@example.com
```

## 3. Fill in your company's details

Open the settings with `sudo nano .env` and set:

| Setting | What to write |
|---|---|
| `SWAPARANG_LEGAL_OPERATOR` | your company's name |
| `SWAPARANG_LEGAL_CONTACT` | an email address for privacy questions |
| `SWAPARANG_LEGAL_HOSTING` | who runs the server (your company, AWS, ...) |
| `SWAPARANG_LEGAL_HOSTING_REGION` | where it stands, e.g. `Mumbai, India` |
| `SWAPARANG_GUEST` | leave at `0`: only people with an account get in |
| `SWAPARANG_SSO_SIGNUP` | `closed`, if you turn on Google or GitHub sign-in and add people yourself |

Then: `sudo docker compose up -d`

The pages at `/privacy`, `/terms` and `/dpa` are drafts. Have your lawyer read them.

## 4. First sign-in

1. Open `https://swaparang.example.com`, sign in as `admin` and change the password.
2. Under **Users & account**, turn on the second sign-in step and keep the recovery codes safe.
3. Remove the first password from the server: in `.env`, empty the line `SWAPARANG_ADMIN_PASSWORD=`.
4. Under **Users & account**, add your people.

## 5. Connect your AI service

1. Open **Keys & connections** and choose **Add connection**. Pick your service, paste its API key and name a model.
2. Press **Test** beside it. It should say **Working**.
3. Choose **Create key** and pick that connection. Use one key for each person or app.
4. Press **Change** beside the key to add a backup service.

In your apps, set the base URL to `https://swaparang.example.com/v1` and use the Swaparang key as the API key.

## 6. Check the install

Create a key that sends to **Bundled local models (Ollama)**, then run this with the key in place of `swp_...`:

```bash
sudo docker compose exec -e SWAPARANG_CHECK_KEY=swp_... cloak node scripts/post-deploy-check.mjs https://swaparang.example.com
```

Every line should say `PASS`. It uses made-up data only. Revoke that key afterwards.

Then send a message with a made-up name and phone number through your own AI connection, and open **Traffic**.
It shows what the AI service received: the name and number must be different there, and right in your reply.

**Don't use real customer data before this step has passed.**

## 7. Backups

Do this before real use. If the server is lost without a backup, earlier replies can't be turned back
into real values. Follow [README-backups.md](oracle/README-backups.md). Keep the private backup key off the
server, in two safe places, and run the restore test once.

## 8. Pictures and scans (optional)

Keys refuse pictures unless you turn this on. In `.env`, set:

```bash
COMPOSE_PROFILES=ocr
OCR_URL=http://ocr:8090
```

Run `sudo docker compose up -d --build`, then create a key with images allowed.

## 9. Looking after it

| When | What |
|---|---|
| Every week | Look at **Review queue** for details people reported as missed |
| Every week | Check that a new backup is there: `ls -lt /var/backups/cloak` |
| Every month | Update (below), and remove accounts and keys of people who left |
| Always | Have a monitor outside the server watch `https://swaparang.example.com/healthz` |

**Update** (backups from step 7 must be set up first, because the script makes one before it changes anything):

```bash
cd swaparang/deploy/oracle
git fetch origin main
./deploy.sh "$(git rev-parse origin/main)"
```

A new version that doesn't start properly is replaced by the old one. To go back by hand: `./deploy.sh rollback`

## If something goes wrong

| What you see | What to do |
|---|---|
| The page doesn't open | `sudo docker compose ps`: every line should say `Up`. Check that the name points to this server and ports 80 and 443 are open |
| Certificate warning | Port 80 must be reachable from the internet. See `sudo docker compose logs caddy` |
| "Swaparang could not check this for personal data, so it was not sent" | The checking models are still loading or have stopped. Nothing was sent. Wait a few minutes, then look at `sudo docker compose ps` and `sudo docker compose logs ollama-pull` |
| Forgotten admin password | Set a new `SWAPARANG_ADMIN_PASSWORD` and `SWAPARANG_ADMIN_RESET=true` in `.env`, run `sudo docker compose up -d`, sign in, then remove both and run it again |

## What to know before real use

- Masking lowers the risk a lot but doesn't catch everything. A number with nothing beside it to say what it
  is, or a city name in a sentence, can get through.
- Everything runs on one server. If it stops, so do the apps that send through it.
- `.env` holds the secrets that open the stored data. Nobody but the server's administrator should read it.

## Private network

With a name ending in `.internal` or `.local`, the server makes its own certificate and needs no public
port. Your users' computers must trust it. Copy it from the server and add it the way you add other
company certificates:

```bash
sudo docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt swaparang-root.crt
```

In step 6, add `--insecure` at the end of the command.
