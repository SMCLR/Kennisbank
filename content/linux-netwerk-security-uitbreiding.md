---
id: linux-curl-wget-netwerk-cli
title: Netwerk-CLI op Linux: curl, wget en poorttests met nc
category: linux
subcategory: Netwerk
description: HTTP/HTTPS-verzoeken inspecteren, bestanden downloaden en TCP/UDP-poorten testen vanaf de Linux-opdrachtregel met curl, wget en netcat (nc).
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; RHEL/Rocky Linux 9
version: curl 7.81+/8.x, GNU Wget 1.21+ en netcat-openbsd (op RHEL/Rocky vaak nmap-ncat)
difficulty: gemiddeld
tech: [Linux, curl, wget, netcat, HTTP, TLS]
tags: [curl, wget, nc, netcat, http, https, tls, ssl, download, headers, redirect, api, rest, poort testen, port check, tcp, udp, timeout, resolve, sni, proxy, cli, netwerk, troubleshooting]
wp: [B1-K1-W1, B1-K2-W2, B1-K3-W2]
related: [http-statuscodes-rest, linux-netwerk-ip-ss-netplan, tls-certificaten-openssl, linux-reverse-proxy-nginx-certbot, linux-systemd-resolved-dns-hosts, test-netconnection]
rights: Geen verhoogde rechten nodig voor tests en downloads in eigen mappen; sudo alleen voor pakketinstallatie
status: official
errorcodes: [curl: (6) Could not resolve host, curl: (7) Failed to connect, curl: (28) Operation timed out, curl: (60) SSL certificate problem, 403 Forbidden, Connection refused]
source: curl documentatie en man-pagina | https://curl.se/docs/manpage.html | official | niet live gecontroleerd (2026-12)
source: GNU Wget handleiding | https://www.gnu.org/software/wget/manual/ | official | niet live gecontroleerd (2026-12)
source: nc(1) OpenBSD netcat man-pagina | https://manpages.debian.org/bookworm/netcat-openbsd/nc.1.en.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Op een Linux-server zonder grafische omgeving heb je geen browser om een website, API, download of firewallpoort te testen. Met `curl`, `wget` en `nc` (netcat) controleer je direct vanaf de opdrachtregel of DNS, TCP/UDP-bereikbaarheid, TLS-certificaten en HTTP-antwoorden kloppen, en haal je bestanden betrouwbaar binnen.

## Wanneer gebruik je dit?

- Je wilt na het instellen van een webserver of reverse proxy controleren welke HTTP-statuscode, redirect en headers terugkomen.
- Je wilt een virtuele host of TLS-certificaat testen op een specifiek IP-adres nog voordat de publieke DNS is aangepast.
- Je moet een installatiebestand of archief downloaden en hervatten bij een trage of onderbroken verbinding.
- Je wilt controleren of een TCP- of UDP-poort op een andere server bereikbaar is (het Linux-equivalent van `Test-NetConnection`).

## Vergelijking: curl, wget en nc

| Tool | Sterk punt | Standaarduitvoer | Typisch beheergebruik |
|---|---|---|---|
| `curl` | HTTP/HTTPS-diagnostiek, headers, TLS/SNI, API-aanroepen, scripting | Standaarduitvoer (stdout) | Headers lezen, redirects volgen, REST-API testen, healthchecks |
| `wget` | Bestanden downloaden, hervatten en recursief ophalen | Slaat direct op als bestand | ISO's, pakketten of archieven downloaden op een server |
| `nc` | Ruwe TCP- en UDP-verbindingen zonder HTTP-laag | Statusmelding of ruwe data | Controleren of poort 22, 443, 3306 of 5432 open en bereikbaar is |

## Commando's met curl

Inspecteren en diagnosticeren (alleen lezen):

```bash safe
# Alleen HTTP-responseheaders ophalen (HEAD-verzoek)
curl -I https://portal.voorbeeld.nl

# Redirects volgen en alle tussenstappen in headers tonen
curl -IL https://portal.voorbeeld.nl

# Uitgebreide uitvoer: DNS, TCP-verbinding, TLS-handshake en headers
curl -v --max-time 5 https://portal.voorbeeld.nl

# Alleen statuscode en totale laadtijd tonen (handig in scripts en monitoring)
curl -sS -o /dev/null -w "HTTP %{http_code} | tijd: %{time_total}s\n" https://portal.voorbeeld.nl

# Specifieke webserver testen met echte Host-header en SNI zonder DNS aan te passen
curl -I --resolve portal.voorbeeld.nl:443:192.0.2.20 https://portal.voorbeeld.nl

# HTTP-hostheader testen tegen een intern IP-adres
curl -I -H "Host: portal.voorbeeld.nl" http://10.10.20.20
```

Bestanden ophalen en API-verzoeken sturen (wijzigt lokale bestanden of stuurt data naar een server):

```bash change
# Bestand downloaden, redirects volgen en falen bij HTTP 4xx/5xx
curl -fSL -o /tmp/app-release.tar.gz https://downloads.voorbeeld.nl/app-release.tar.gz

# Downloaden met oorspronkelijke bestandsnaam uit de URL
curl -fSLO https://downloads.voorbeeld.nl/app-release.tar.gz

# JSON-verzoek versturen naar een interne API
curl -fS -X POST \
  -H "Content-Type: application/json" \
  -d '{"host":"srv-app01","status":"onderhoud"}' \
  https://api.contoso.local/v1/events
```

## Commando's met wget

Controleren of een URL beschikbaar is zonder het bestand op te slaan (alleen lezen):

```bash safe
wget --spider --server-response https://downloads.voorbeeld.nl/app-release.tar.gz
```

Bestanden downloaden en hervatten (schrijft naar schijf):

```bash change
# Bestand downloaden naar de huidige map
wget https://downloads.voorbeeld.nl/app-release.tar.gz

# Opslaan onder een eigen pad en bestandsnaam
wget -O /tmp/app-release.tar.gz https://downloads.voorbeeld.nl/app-release.tar.gz

# Onderbroken download hervatten met bandbreedtelimiet
wget -c --limit-rate=5m -O /tmp/app-release.tar.gz https://downloads.voorbeeld.nl/app-release.tar.gz

# Rustige uitvoer met alleen voortgangsbalk
wget -q --show-progress https://downloads.voorbeeld.nl/app-release.tar.gz
```

## Poorttests met nc (netcat)

TCP- en UDP-bereikbaarheid testen zonder data te verzenden (alleen lezen):

```bash safe
# Enkele TCP-poort testen met 3 seconden time-out
nc -vz -w 3 10.10.20.15 443

# Meerdere TCP-poorten controleren (bijvoorbeeld SSH, HTTP en PostgreSQL)
nc -vz -w 3 10.10.20.15 22 80 443 5432

# Poortbereik testen
nc -vz -w 2 10.10.20.15 8080-8085

# UDP-poort testen (let op: bij UDP is geen antwoord niet altijd bewijs dat de poort dicht is)
nc -vzu -w 3 10.10.1.10 53
```

Pakketten installeren indien `curl`, `wget` of `nc` ontbreken op Ubuntu/Debian:

```bash change admin
sudo apt update
sudo apt install curl wget netcat-openbsd
```

## Belangrijkste opties en vlaggen

| Tool en optie | Betekenis |
|---|---|
| `curl -I` | Verstuurt een `HEAD`-verzoek en toont alleen de responseheaders |
| `curl -L` | Volgt HTTP-redirects (`301`, `302`, `307`, `308`) automatisch |
| `curl -f` | Laat `curl` een fout-exitcode (22) geven bij HTTP-statuscodes vanaf 400 |
| `curl -sS` | Verbergt de voortgangsbalk (`-s`), maar toont wel foutmeldingen (`-S`) |
| `curl -v` | Uitgebreide diagnose-uitvoer met TLS-handshake en request-/responseheaders |
| `curl --resolve HOST:POORT:IP` | Koppelt een hostnaam tijdelijk aan een IP-adres inclusief correcte TLS-SNI |
| `curl --max-time N` | Maximale totale looptijd in seconden (voorkomt hangende scripts) |
| `wget -O PAD` | Schrijft het gedownloade bestand naar het opgegeven pad |
| `wget -c` | Hervat een deels binnengehaald bestand (continue) |
| `wget --spider` | Controleert alleen of het bestand bestaat zonder het op te slaan |
| `nc -vz -w 3` | Scant zonder data te zenden (`-z`), geeft leesbare uitvoer (`-v`) en stopt na 3 seconden (`-w 3`) |

## Voorbeeld en voorbeelduitvoer

Je hebt een nieuwe reverse proxy geconfigureerd op `192.0.2.20` voor `portal.voorbeeld.nl` en wilt voor de DNS-overgang controleren of poort 443 open staat en HTTPS met een geldig certificaat antwoordt:

```bash safe
nc -vz -w 3 192.0.2.20 443
curl -IL --max-time 5 --resolve portal.voorbeeld.nl:443:192.0.2.20 https://portal.voorbeeld.nl
```

Voorbeelduitvoer (waarden verschillen per omgeving):

```text output
Connection to 192.0.2.20 443 port [tcp/https] succeeded!
HTTP/2 200
server: nginx
date: Tue, 01 Dec 2026 09:45:12 GMT
content-type: text/html; charset=utf-8
strict-transport-security: max-age=31536000
```

De eerste regel bevestigt dat de TCP-handshake op poort 443 slaagt. De `curl`-uitvoer bevestigt dat TLS met SNI voor `portal.voorbeeld.nl` geldig is en de applicatie `HTTP/2 200` teruggeeft.

## Veelvoorkomende fouten

- `curl: (6) Could not resolve host`: DNS-naam bestaat niet of de resolver werkt niet. Controleer met `resolvectl query` of `dig`.
- `curl: (7) Failed to connect` of `Connection refused`: de server is bereikbaar, maar er luistert geen proces op die poort of de firewall stuurt een TCP `RST`. Controleer met `ss -tlnp` op de doelserver.
- `curl: (28) Operation timed out`: pakketten worden onderweg gedropt door een firewall of een routingprobleem. Controleer lokale firewall (`ufw`/`nft`) en tussenliggende firewalls.
- `curl: (60) SSL certificate problem`: het certificaat is verlopen, zelfondertekend, mist een tussenliggend CA-certificaat of past niet bij de hostnaam. Gebruik `curl -v` of `openssl s_client` om de oorzaak te zien.
- `curl -o bestand.tar.gz` slaat stilletjes een HTML-foutpagina op: zonder `-f` geeft `curl` bij HTTP 404 of 500 exitcode 0 en schrijft de foutpagina naar het doelbestand. Gebruik daarom `-fSL` bij downloads.
- `nc -vzu` meldt `succeeded!` op een geblokkeerde UDP-poort: UDP kent geen handshake; zonder ICMP Port Unreachable lijkt een gedropte poort soms open. Test UDP-diensten zoals DNS liever met een protocolspecifieke tool (`dig`).

## Controle achteraf

- Controleer bij gedownloade software altijd de integriteit met `sha256sum` tegen de officiele checksum van de leverancier.
- Bevestig dat HTTPS-checks slagen zonder `-k` (`--insecure`), zodat je zeker weet dat de certificaatketen vertrouwd is.
- Controleer in scripts de exitcode (`echo $?`) nadat je `curl -fS` of `wget` hebt gedraaid.

## Waarschuwingen

> [!WAARSCHUWING] Voer nooit blind `curl https://... | sudo bash` uit op een productieserver. Download het script eerst, lees de inhoud en controleer de herkomst voordat je het uitvoert.

> [!LET OP] Gebruik `curl -k` (`--insecure`) of `wget --no-check-certificate` alleen tijdelijk tijdens lokale foutopsporing, nooit in geautomatiseerde scripts of productieomgevingen, omdat daarmee certificaatcontrole volledig wordt uitgeschakeld.

> [!VERIFIEER] De opties van `nc` verschillen per implementatie: Ubuntu en Debian leveren meestal `netcat-openbsd`, terwijl RHEL/Rocky vaak `nmap-ncat` gebruiken en oudere systemen `netcat-traditional`. Controleer met `nc -h` of `-z` en `-w` op jouw distributie hetzelfde werken.

---
id: linux-nftables-iptables-basis
title: Linux-firewall onder de motorkap: nftables en iptables basis
category: linux
subcategory: Firewall
description: De opbouw van nftables (tabellen, chains, hooks en regels) en de verhouding tot iptables en ufw begrijpen, regels veilig inspecteren en een basis-ruleset opzetten.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; RHEL/Rocky Linux 9
version: nftables (nft) als moderne netfilter-interface; iptables-nft compatibiliteitslaag op Ubuntu 20.04+, Debian 10+ en RHEL 8+
difficulty: gevorderd
tech: [Linux, nftables, iptables, netfilter, Firewall]
tags: [nftables, nft, iptables, ip6tables, netfilter, firewall, ruleset, table, chain, hook, inet, filter, input, forward, output, stateful, established, related, drop, accept, masquerade, nat, ufw, firewalld, poorten]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [linux-ufw-firewall, firewall-zones-dmz-stateful-nat, linux-fail2ban-ssh-bescherming, linux-netwerk-ip-ss-netplan, hardening-checklist-windows-linux, windows-firewall-regels]
rights: Root of sudo vereist voor het bekijken, testen en wijzigen van alle firewallregels
status: official
errorcodes: [Operation not permitted, Could not process rule, syntax error, No such file or directory, Connection timed out]
source: nftables wiki (Netfilter project) | https://wiki.nftables.org/ | official | niet live gecontroleerd (2026-12)
source: nft(8) man-pagina | https://manpages.debian.org/bookworm/nftables/nft.8.en.html | official | niet live gecontroleerd (2026-12)
source: iptables(8) man-pagina | https://manpages.debian.org/bookworm/iptables/iptables.8.en.html | official | niet live gecontroleerd (2026-12)
---

## Doel

In de Linux-kernel verzorgt het subsysteem `netfilter` het filteren van netwerkpakketten en NAT. Waar `ufw` (Ubuntu) en `firewalld` (RHEL/Rocky) gebruiksvriendelijke schillen zijn, is `nftables` de moderne opvolger van `iptables` waarmee de kernelfirewall rechtstreeks wordt aangestuurd. Door `nftables` en `iptables` te begrijpen, kun je altijd precies zien welke regels echt actief zijn, problemen met geblokkeerd verkeer oplossen en strakke basisregels opstellen.

## Wanneer gebruik je dit?

- Je wilt op een server precies controleren welke firewallregels actief zijn, inclusief regels die door `ufw`, `firewalld`, Fail2ban of Docker zijn toegevoegd.
- Je beheert een Debian-, Ubuntu- of RHEL-server rechtstreeks met `/etc/nftables.conf` zonder `ufw`.
- Je komt in oudere documentatie of op bestaande servers `iptables`-regels tegen en wilt deze kunnen lezen of vertalen naar `nftables`.

## Concept: nftables versus iptables

| Onderdeel | `iptables` (ouder model) | `nftables` (`nft`, modern model) |
|---|---|---|
| IPv4 en IPv6 | Aparte tools (`iptables` en `ip6tables`) | Gecombineerd in de adresfamilie `inet` |
| Tabellen en chains | Vaste ingebouwde tabellen (`filter`, `nat`, `mangle`) | Zelf te definieren tabellen en chains gekoppeld aan kernel-hooks |
| Herladen van regels | Regel voor regel (tijdelijk inconsistente staat mogelijk) | Atomair via `nft -f` (alles tegelijk toegepast) |
| Sets (meerdere poorten/IP's) | Aparte extensies (`multiport`, `ipset`) | Ingebouwd, bijvoorbeeld `tcp dport { 80, 443 }` |
| Status op moderne Linux | Vaak een vertaallaag (`iptables-nft`) bovenop `nftables` | Standaard kernelinterface in Debian 10+, Ubuntu 20.04+, RHEL 8+ |

De drie belangrijkste netfilter-hooks voor hostbeveiliging zijn:

- `input`: verkeer bestemd voor de server zelf.
- `forward`: verkeer dat door de server heen wordt gerouteerd (bijvoorbeeld router, VPN-gateway of Docker-containers).
- `output`: verkeer dat vanaf de server zelf vertrekt.

## Huidige regels veilig inspecteren

Controleer eerst welke firewall actief is en welke regels in de kernel staan (alleen lezen):

```bash safe admin
# Volledige actieve nftables-ruleset tonen
sudo nft list ruleset

# Zelfde overzicht inclusief handle-nummers (nodig om later een losse regel te verwijderen)
sudo nft -a list ruleset

# Controleren of iptables op dit systeem de nftables-backend gebruikt
sudo iptables -V

# Actieve iptables-regels en pakkettellers bekijken (zonder DNS-opzoekingen)
sudo iptables -L -n -v --line-numbers
sudo iptables -t nat -L -n -v
```

## Basisconfiguratie opzetten met nftables

Voordat je `nftables` rechtstreeks beheert, kies je bewust voor een enkele firewallbeheerder. Gebruik op een server dus ofwel `ufw`, ofwel `firewalld`, ofwel rechtstreeks `nftables.service`. Maak eerst een back-up van de huidige regels:

```bash change admin
sudo nft list ruleset > /root/nftables-backup.conf
```

Een overzichtelijke, stateful basisconfiguratie in `/etc/nftables.conf` die standaard al het inkomend en doorgestuurd verkeer blokkeert, maar loopback, bestaande verbindingen, noodzakelijke ICMP/ICMPv6, SSH vanaf het beheernetwerk `10.10.99.0/24` en HTTP/HTTPS toestaat:

```text change admin
#!/usr/sbin/nft -f

flush ruleset

table inet filter {
    chain input {
        type filter hook input priority 0; policy drop;

        # Loopback altijd toestaan (nodig voor lokale diensten)
        iif "lo" accept

        # Ongeldige pakketten direct negeren
        ct state invalid drop

        # Antwoorden op bestaande verbindingen toestaan (stateful)
        ct state established,related accept

        # ICMP en ICMPv6 toestaan (ICMPv6 is verplicht voor IPv6 Neighbor Discovery)
        ip protocol icmp accept
        ip6 nexthdr ipv6-icmp accept

        # SSH alleen vanaf het beheernetwerk
        ip saddr 10.10.99.0/24 tcp dport 22 accept

        # Webverkeer voor iedereen toestaan
        tcp dport { 80, 443 } accept
    }

    chain forward {
        type filter hook forward priority 0; policy drop;
    }

    chain output {
        type filter hook output priority 0; policy accept;
    }
}
```

Test eerst de syntaxis zonder iets te wijzigen (alleen lezen):

```bash safe admin
sudo nft -c -f /etc/nftables.conf
```

Alleen als `nft -c -f` zonder fouten eindigt, laad je de configuratie atomair en activeer je de dienst voor na herstart:

```bash change admin
sudo nft -f /etc/nftables.conf
sudo systemctl enable --now nftables
```

Een losse regel tijdelijk toevoegen of op basis van handle verwijderen (wijzigt de actieve ruleset, maar niet automatisch `/etc/nftables.conf`):

```bash change admin
# Tijdelijk poort 8080 openen in de actieve input-chain
sudo nft add rule inet filter input tcp dport 8080 accept

# Regel verwijderen met het handle-nummer uit "nft -a list ruleset"
sudo nft delete rule inet filter input handle 14
```

Ter referentie: op systemen die nog direct `iptables` gebruiken, zien vergelijkbare regels er zo uit:

```bash change admin
# Bestaande verbindingen en SSH toestaan via iptables
sudo iptables -A INPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
sudo iptables -A INPUT -s 10.10.99.0/24 -p tcp --dport 22 -j ACCEPT

# Regel nummer 3 uit de INPUT-chain verwijderen
sudo iptables -D INPUT 3
```

Alle nftables-regels direct wissen (destructief: verwijdert ook regels van ufw, Fail2ban en Docker):

```bash danger admin
sudo nft flush ruleset
```

## Belangrijkste begrippen en opties

| Onderdeel | Betekenis |
|---|---|
| `table inet filter` | Tabel die zowel IPv4- als IPv6-verkeer verwerkt |
| `hook input priority 0` | Koppelt de chain aan inkomend verkeer met standaardprioriteit |
| `policy drop` | Standaardactie als geen enkele regel matcht: pakket stil weggooien |
| `ct state established,related` | Stateful filter via connection tracking; laat antwoorden op toegestane sessies door |
| `nft -c -f PAD` | Controleert de syntaxis van een bestand zonder de regels toe te passen (`--check`) |
| `nft -a list ruleset` | Toont het unieke `# handle N`-nummer achter elke regel voor gericht verwijderen |
| `iptables -L -n -v` | Toont chains met numerieke IP's/poorten (`-n`) en pakket-/bytetellers (`-v`) |

## Voorbeeld en voorbeelduitvoer

Met `sudo nft -a list ruleset` controleer je welke regels en handles actief zijn op een webserver. Voorbeelduitvoer (handle-nummers verschillen per systeem):

```text output
table inet filter { # handle 1
        chain input { # handle 2
                type filter hook input priority filter; policy drop;
                iif "lo" accept # handle 4
                ct state invalid drop # handle 5
                ct state established,related accept # handle 6
                ip protocol icmp accept # handle 7
                ip6 nexthdr ipv6-icmp accept # handle 8
                ip saddr 10.10.99.0/24 tcp dport 22 accept # handle 9
                tcp dport { 80, 443 } accept # handle 10
        }
        chain forward { # handle 3
                type filter hook forward priority filter; policy drop;
        }
        chain output { # handle 11
                type filter hook output priority filter; policy accept;
        }
}
```

Je ziet direct dat de standaardpolicy op `input` en `forward` op `drop` staat, en dat de SSH-regel alleen verkeer uit `10.10.99.0/24` doorlaat.

## Veelvoorkomende fouten

- `ufw` en `nftables.service` door elkaar gebruiken: `flush ruleset` in `/etc/nftables.conf` wist alle regels die `ufw`, `firewalld`, Fail2ban of Docker hebben aangemaakt. Kies een beheerlaag en houd je daaraan.
- `iif "lo" accept` vergeten bij `policy drop`: lokale diensten zoals `systemd-resolved` (`127.0.0.53`) en lokale databases kunnen dan niet meer met zichzelf communiceren.
- `ct state established,related accept` vergeten: uitgaande verbindingen zoals `apt update` of DNS-aanvragen krijgen geen antwoord meer terug.
- `ip6 nexthdr ipv6-icmp accept` blokkeren op een IPv6-host: zonder ICMPv6 werken Neighbor Discovery (NDP) en adresconfiguratie niet.
- Losse regels toevoegen met `nft add rule` zonder `/etc/nftables.conf` bij te werken: na een herstart zijn die wijzigingen verdwenen.
- `Operation not permitted`: het commando is zonder `sudo` uitgevoerd.

## Controle achteraf

- Draai `sudo nft -c -f /etc/nftables.conf` en controleer dat er geen syntaxfouten zijn.
- Open een tweede SSH-sessie om te bevestigen dat beheertoegang werkt voordat je de eerste sessie sluit.
- Controleer met `systemctl is-enabled nftables` dat de firewall automatisch start na een reboot.
- Test toegestane en geblokkeerde poorten vanaf een andere host met `nc -vz` of `curl`.

## Waarschuwingen

> [!GEVAAR] Een foutieve `policy drop`-configuratie zonder geldige SSH-regel sluit je direct buiten op een externe server. Test altijd eerst met `nft -c -f`, houd een tweede SSH-sessie of VM-console open en oefen op een test-VM.

> [!WAARSCHUWING] Gebruik `nft flush ruleset` niet op een server waar Docker actief is zonder Docker-herstart of aparte tabelscheiding; Docker beheert eigen netfilter-regels voor container-NAT en isolatie.

> [!VERIFIEER] Op Ubuntu Server staat standaard `ufw` klaar en is `nftables.service` vaak nog niet geinstalleerd of ingeschakeld. Controleer met `systemctl status ufw nftables` welke dienst jouw distributie gebruikt voordat je configuraties overzet.

---
id: linux-apparmor-selinux-basis
title: Mandatory Access Control (MAC) op Linux: AppArmor en SELinux basis
category: linux
subcategory: Security
description: Begrijpen hoe AppArmor (Ubuntu/Debian) en SELinux (RHEL/Rocky) processen beperken, blokkades in logs herkennen en veilig troubleshooten zonder MAC uit te schakelen.
kind: reference
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12 (AppArmor); RHEL/Rocky Linux 9 (SELinux)
version: AppArmor standaard op Ubuntu/Debian; SELinux standaard in Enforcing-modus op RHEL/Rocky/AlmaLinux 8 en 9
difficulty: gevorderd
tech: [Linux, AppArmor, SELinux, MAC, Security]
tags: [apparmor, selinux, mac, dac, mandatory access control, aa-status, aa-complain, aa-enforce, aa-logprof, getenforce, setenforce, sestatus, restorecon, semanage, setsebool, audit2why, avc, denied, hardening, permissies, ubuntu, rhel]
wp: [B1-K2-W2, P2-K2-W1, P2-K2-W2]
related: [linux-permissies-chmod-chown, hardening-checklist-windows-linux, linux-auditd-beveiligingslogs, linux-troubleshooting-logs, linux-diagnosepad-service-start-niet, cia-triad-least-privilege]
rights: Root of sudo vereist voor profielstatus, auditlogs en het wijzigen van modi of labels
status: official
errorcodes: [Permission denied, apparmor="DENIED", avc: denied, Operation not permitted, 403 Forbidden]
source: Ubuntu Server documentatie: AppArmor | https://ubuntu.com/server/docs | official | niet live gecontroleerd (2026-12)
source: aa-status(8) man-pagina | https://manpages.debian.org/bookworm/apparmor/aa-status.8.en.html | official | niet live gecontroleerd (2026-12)
source: Red Hat Enterprise Linux documentatie (SELinux) | https://docs.redhat.com/ | official | niet live gecontroleerd (2026-12)
source: AppArmor projectdocumentatie | https://apparmor.net/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Klassieke Linux-bestandsrechten (`chmod` en `chown`) heten DAC (Discretionary Access Control): de eigenaar bepaalt wie bij een bestand mag. Als een web- of databaseservice wordt gecompromitteerd, kan een aanvaller toch alles lezen waar dat account rechten op heeft. Mandatory Access Control (MAC) via AppArmor of SELinux legt daar een extra beveiligingslaag bovenop die per proces afdwingt welke paden, netwerkpoorten en systeemaanroepen toegestaan zijn.

## Wanneer gebruik je dit?

- Een dienst geeft `Permission denied` of `403 Forbidden` terwijl `ls -l` laat zien dat de normale eigenaar en rechten kloppen.
- Je hebt de datamap of luisterpoort van een dienst (zoals nginx, MariaDB of Bind) naar een afwijkende locatie verplaatst.
- Je wilt tijdens een security-audit controleren of de verplichte procesisolatie op een Ubuntu-, Debian- of RHEL-server actief is.

## Vergelijking: DAC, AppArmor en SELinux

| Kenmerk | AppArmor | SELinux |
|---|---|---|
| Standaard distributies | Ubuntu, Debian, SUSE | RHEL, Rocky Linux, AlmaLinux, Fedora |
| Werking | Padgebaseerde profielen in `/etc/apparmor.d/` | Labelgebaseerde contexten (`gebruiker:rol:type:niveau`) op processen, bestanden en poorten |
| Modi | `enforce` (blokkeert), `complain` (logt alleen), `unconfined` | `Enforcing` (blokkeert), `Permissive` (logt alleen), `Disabled` (uit) |
| Configuratie aanpassen | Profiel of lokaal override-bestand in `/etc/apparmor.d/local/` | Labels herstellen (`restorecon`), padregels (`semanage`) of booleans (`setsebool`) |
| Waar zoek je blokkades? | `journalctl -k`, `/var/log/syslog` of `/var/log/audit/audit.log` (`DENIED`) | `/var/log/audit/audit.log` of `ausearch -m avc` (`avc: denied`) |

## AppArmor beheren (Ubuntu en Debian)

Status en blokkades bekijken (alleen lezen):

```bash safe admin
# Overzicht van geladen profielen in enforce- en complain-modus
sudo aa-status

# Zoeken naar AppArmor-blokkades in de kernellogs
sudo journalctl -k --no-pager | grep -i apparmor

# Controleren of een specifiek profiel in /etc/apparmor.d bestaat
ls -la /etc/apparmor.d/
```

Voor het wisselen van profielmodi zijn op Ubuntu/Debian de hulpmiddelen uit `apparmor-utils` nodig. Alleen voor tijdelijke diagnose op een specifiek profiel zet je een profiel op `complain` en na herstel weer terug op `enforce`:

```bash change admin
# Hulpmiddelen installeren (alleen indien aa-complain ontbreekt)
sudo apt update
sudo apt install apparmor-utils

# Een specifiek profiel tijdelijk op complain-modus zetten voor diagnose
sudo aa-complain /usr/sbin/named

# Profiel weer strikt afdwingen na aanpassing van de lokale regel
sudo aa-enforce /usr/sbin/named

# Profielen herladen na wijziging in /etc/apparmor.d/local/
sudo systemctl reload apparmor
```

## SELinux beheren (RHEL en Rocky Linux)

Status, contextlabels en AVC-blokkades bekijken (alleen lezen):

```bash safe admin
# Korte en uitgebreide SELinux-status bekijken
getenforce
sestatus

# SELinux-context van bestanden en processen bekijken (-Z)
ls -Z /var/www/html
ps -eZ | grep -E "httpd|nginx"

# Recente SELinux-blokkades (AVC denials) opzoeken
sudo ausearch -m avc -ts recent

# Controleren welke SELinux-booleans voor de webserver actief zijn
getsebool -a | grep httpd
```

Veelvoorkomende SELinux-oplossingen zonder SELinux uit te schakelen (wijzigt labels, beleid of booleans):

```bash change admin
# Standaardlabels herstellen (bijvoorbeeld na het verplaatsen van bestanden met mv)
sudo restorecon -Rv /var/www/html

# Eigen webmap blijvend het juiste type geven en toepassen
sudo semanage fcontext -a -t httpd_sys_content_t "/srv/web(/.*)?"
sudo restorecon -Rv /srv/web

# Webserver toestaan om uitgaande reverse-proxyverbindingen te maken (-P is persistent)
sudo setsebool -P httpd_can_network_connect on

# Afwijkende TCP-poort (8081) toestaan voor de webserver
sudo semanage port -a -t http_port_t -p tcp 8081
```

Alleen voor een korte isolatietest op een testserver of gecontroleerde diagnose (verlaagt bescherming op de hele host tot herstart of `setenforce 1`):

```bash danger admin
# Tijdelijk naar Permissive (logt wel, blokkeert niet) om te bevestigen dat SELinux de oorzaak is
sudo setenforce 0

# Direct na de korte test weer terug naar Enforcing
sudo setenforce 1
```

## Belangrijkste commando's en begrippen

| Commando of begrip | Platform | Betekenis |
|---|---|---|
| `aa-status` | AppArmor | Toont aantallen profielen in `enforce`, `complain` en processen zonder profiel |
| `aa-complain` / `aa-enforce` | AppArmor | Zet een profiel in log-modus of afdwingmodus |
| `getenforce` / `sestatus` | SELinux | Toont huidige modus (`Enforcing`, `Permissive`, `Disabled`) en actief beleid (`targeted`) |
| `ls -Z` / `ps -eZ` | SELinux | Toont het SELinux-beveiligingslabel van bestanden of draaiende processen |
| `restorecon -Rv PAD` | SELinux | Herstelt het standaard SELinux-label volgens het systeembeleid |
| `semanage fcontext` / `port` | SELinux | Voegt blijvende pad- of poortregels toe (pakket `policycoreutils-python-utils`) |
| `setsebool -P NAAM on` | SELinux | Schakelt een vooraf gedefinieerde beleidsschakelaar blijvend in |

## Voorbeeld en voorbeelduitvoer

Op een Ubuntu Server controleer je met `sudo aa-status` of AppArmor actief is en welke profielen handhaven. Voorbeelduitvoer (aantallen verschillen per systeem):

```text output
apparmor module is loaded.
34 profiles are loaded.
32 profiles are in enforce mode.
   /usr/sbin/cupsd
   /usr/sbin/named
   /usr/sbin/tcpdump
2 profiles are in complain mode.
0 profiles are in kill mode.
4 processes have profiles defined.
4 processes are in enforce mode.
```

Op een Rocky Linux-webserver controleer je na het verplaatsen van `index.html` uit `/home/jan` het SELinux-label met `ls -Z /var/www/html/index.html`:

```text output
unconfined_u:object_r:user_home_t:s0 /var/www/html/index.html
```

Omdat `mv` het bronlabel `user_home_t` meeneemt, weigert `httpd` (type `httpd_t`) toegang met `403 Forbidden`. Na `sudo restorecon -v /var/www/html/index.html` verandert het label naar `httpd_sys_content_t` en werkt de website direct, terwijl SELinux gewoon op `Enforcing` blijft staan.

## Veelvoorkomende fouten

- MAC volledig uitschakelen als snelle oplossing (`SELINUX=disabled` in `/etc/selinux/config` of `systemctl disable apparmor`): daarmee haal je een belangrijke beveiligingslaag weg. Los altijd het label, de boolean of het profiel op.
- Bestanden met `mv` naar `/var/www/html` verplaatsen op een SELinux-host: `mv` behoudt het oude label (`user_home_t`), terwijl `cp` het doellabel van de map overneemt. Herstel na `mv` altijd met `restorecon -Rv`.
- Nginx of Apache op een RHEL/Rocky-server gebruiken als reverse proxy zonder `httpd_can_network_connect`: de proxy geeft `502 Bad Gateway` terwijl de backend wel bereikbaar is via `curl`. Schakel de boolean in met `setsebool -P httpd_can_network_connect on`.
- `aa-complain: command not found` op Ubuntu: het pakket `apparmor-utils` is niet standaard geinstalleerd.
- `semanage: command not found` op RHEL/Rocky: installeer `policycoreutils-python-utils` met `dnf`.
- Niet-standaard datamap voor MariaDB of Bind op Ubuntu: AppArmor blokkeert toegang met `apparmor="DENIED"` in `journalctl -k`. Voeg het extra pad toe in `/etc/apparmor.d/local/<profiel>` in plaats van het hoofdprofiel direct te overschrijven.

## Controle achteraf

- Controleer op Ubuntu/Debian met `sudo aa-status` dat testprofielen weer in `enforce mode` staan en dat `journalctl -k | grep -i DENIED` geen nieuwe blokkades toont tijdens normaal gebruik.
- Controleer op RHEL/Rocky met `getenforce` dat de uitvoer `Enforcing` is, en verifieer met `ls -Z` dat de herstelde bestanden het juiste type-label hebben.

## Waarschuwingen

> [!WAARSCHUWING] Laat een productieserver nooit achter in `Permissive`-modus of met uitgeschakelde AppArmor-profielen. Gebruik `complain` of `setenforce 0` uitsluitend kort tijdens diagnose en herstel de afdwingmodus direct daarna.

> [!TIP] Installeer op RHEL/Rocky eventueel `setroubleshoot-server` in een testomgeving zodat `sealert` of `audit2why` direct in leesbare taal uitlegt welke `restorecon`-, `semanage`- of `setsebool`-opdracht een AVC-blokkade oplost.

> [!VERIFIEER] Op Ubuntu 24.04 LTS scherpt AppArmor onder andere het gebruik van unprivileged user namespaces aan, en of blokkades in `/var/log/syslog` of `/var/log/audit/audit.log` verschijnen hangt af van de aanwezigheid van `auditd`. Controleer altijd zowel `journalctl -k` als `/var/log/audit/audit.log` indien aanwezig.

---
id: linux-fail2ban-ssh-bescherming
title: SSH beschermen tegen brute-force met Fail2ban
category: linux
subcategory: Security
description: Fail2ban installeren, configureren via jail.local met de systemd-backend op moderne Ubuntu en Debian, en geblokkeerde IP-adressen veilig beheren.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12
version: Ubuntu Server 22.04/24.04 LTS en Debian 12 (pakket fail2ban; backend = systemd en python3-systemd op Debian 12 en Ubuntu 24.04)
difficulty: gemiddeld
tech: [Linux, Fail2ban, SSH, systemd, Firewall]
tags: [fail2ban, fail2ban-client, jail.local, jail.conf, ssh, sshd, brute-force, brute force, ban, unban, bantime, findtime, maxretry, ignoreip, backend, systemd, journal, beveiliging, hardening, ip blokkeren]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1, P2-K2-W2]
related: [ssh-hardening, linux-ssh-sleutels, linux-ufw-firewall, linux-nftables-iptables-basis, linux-systemctl-journalctl, hardening-checklist-windows-linux]
rights: Root of sudo vereist voor installatie, configuratie in /etc/fail2ban en opdrachten met fail2ban-client
status: official
errorcodes: [No log file for sshd jail, No file(s) found for glob, Failed during configuration, Connection refused, Connection timed out]
source: Fail2ban documentatie en wiki | https://github.com/fail2ban/fail2ban/wiki | official | niet live gecontroleerd (2026-12)
source: fail2ban-client(1) man-pagina | https://manpages.debian.org/bookworm/fail2ban/fail2ban-client.1.en.html | official | niet live gecontroleerd (2026-12)
source: jail.conf(5) man-pagina | https://manpages.debian.org/bookworm/fail2ban/jail.conf.5.en.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Elke Linux-server waarop SSH bereikbaar is, krijgt te maken met geautomatiseerde aanmeldpogingen (brute-force en credential stuffing). Fail2ban leest mislukte inlogpogingen uit de systeemlogs of het systemd-journal en blokkeert het bron-IP tijdelijk via de lokale firewall (`nftables`, `iptables` of `ufw`). Zo beperk je de aanvalsruimte en de logvervuiling als extra verdedigingslaag bovenop SSH-sleutels en firewallregels.

## Wanneer gebruik je dit?

- Je hebt een Linux-server waarop SSH (of een andere dienst) bereikbaar is vanuit een groter netwerk of internet.
- Je ziet in `journalctl -u ssh` of `/var/log/auth.log` grote aantallen meldingen zoals `Failed password` of `Invalid user`.
- Je moet een collega of testclient die per ongeluk geblokkeerd is snel weer deblokkeren (`unbanip`).

## Werking: filter, jail en action

| Onderdeel | Locatie | Taak |
|---|---|---|
| Filter | `/etc/fail2ban/filter.d/` | Reguliere expressies die mislukte inlogpogingen herkennen (zoals `sshd.conf`) |
| Jail | `/etc/fail2ban/jail.local` of `/etc/fail2ban/jail.d/*.local` | Koppelt een filter aan drempelwaarden (`maxretry`, `findtime`, `bantime`) en een actie |
| Action | `/etc/fail2ban/action.d/` | Voert de blokkade uit in de firewall (bijvoorbeeld `nftables-multiport` of `ufw`) |

Bewerk nooit `/etc/fail2ban/jail.conf` rechtstreeks: dat bestand wordt overschreven bij pakketupdates. Zet eigen instellingen altijd in `/etc/fail2ban/jail.local` of in een apart bestand onder `/etc/fail2ban/jail.d/`.

## Procedure: installeren en configureren

1. Installeer Fail2ban en (voor het lezen van het systemd-journal) `python3-systemd`:

```bash change admin
sudo apt update
sudo apt install fail2ban python3-systemd
```

2. Maak een eigen configuratiebestand `/etc/fail2ban/jail.local` aan (of `/etc/fail2ban/jail.d/sshd.local`). Neem altijd loopback en je vaste beheernetwerk op in `ignoreip`, zodat je jezelf niet per ongeluk buitensluit:

```ini change admin
[DEFAULT]
ignoreip = 127.0.0.1/8 ::1 10.10.99.0/24
bantime = 1h
findtime = 10m
maxretry = 5
backend = systemd
banaction = nftables-multiport

[sshd]
enabled = true
port = ssh
mode = normal
```

Gebruik je `ufw` als firewallbeheerder, dan kun je `banaction = ufw` instellen, of `nftables-multiport` laten staan (beide werken in netfilter, maar met `ufw` zie je blokkades eventueel terug in het ufw-beheer; controleer wat op jouw distributie beschikbaar is).

3. Controleer de configuratie op syntaxfouten voordat je herstart (alleen lezen):

```bash safe admin
sudo fail2ban-client -t
```

4. Schakel de dienst in en start of herstart Fail2ban:

```bash change admin
sudo systemctl enable --now fail2ban
sudo systemctl restart fail2ban
```

## Geblokkeerde IP-adressen bekijken en beheren

Status, actieve jails en logs controleren (alleen lezen):

```bash safe admin
# Overzicht van alle actieve jails
sudo fail2ban-client status

# Details van de sshd-jail inclusief geblokkeerde IP-adressen
sudo fail2ban-client status sshd

# Recente bans en foutmeldingen bekijken
sudo tail -n 30 /var/log/fail2ban.log
sudo journalctl -u fail2ban -n 30 --no-pager

# Filter testen tegen het systemd-journal zonder iemand te blokkeren
sudo fail2ban-regex systemd-journal /etc/fail2ban/filter.d/sshd.conf
```

Een IP-adres handmatig deblokkeren of blokkeren (wijzigt de actieve banlijst en firewall):

```bash change admin
# Een specifiek IP-adres direct deblokkeren uit de sshd-jail
sudo fail2ban-client set sshd unbanip 203.0.113.45

# Een verdacht IP-adres handmatig blokkeren
sudo fail2ban-client set sshd banip 203.0.113.45

# Alle huidige blokkades in alle jails opheffen
sudo fail2ban-client unban --all
```

## Parameters

| Instelling | Betekenis |
|---|---|
| `ignoreip` | Spatiegescheiden lijst van IP-adressen of subnetten die nooit geblokkeerd worden |
| `maxretry` | Aantal mislukte pogingen binnen `findtime` voordat een blokkade volgt |
| `findtime` | Tijdsvenster waarbinnen mislukte pogingen worden geteld (bijvoorbeeld `10m`) |
| `bantime` | Duur van de blokkade (bijvoorbeeld `1h`, `1d`; `-1` betekent permanent tot herstart/unban) |
| `bantime.increment` | Indien `true`: verdubbelt of verhoogt de blokkadeduur voor recidivisten |
| `backend = systemd` | Leest direct uit het systemd-journal in plaats van `/var/log/auth.log` |
| `port = ssh` | Poort die geblokkeerd wordt; vul bij een afwijkende SSH-poort het poortnummer in (bijvoorbeeld `2222`) |
| `mode = aggressive` | Strengere SSH-detectie die ook mislukte sleutel- en pre-auth-pogingen sneller meetelt |

## Voorbeeld en voorbeelduitvoer

Na vijf mislukte SSH-aanmeldpogingen vanaf een extern adres `203.0.113.45` controleer je de status met `sudo fail2ban-client status sshd`. Voorbeelduitvoer (aantallen en IP verschillen per omgeving):

```text output
Status for the jail: sshd
|- Filter
|  |- Currently failed:	0
|  |- Total failed:	5
|  `- Journal matches:	_SYSTEMD_UNIT=sshd.service + _COMM=sshd
`- Actions
   |- Currently banned:	1
   |- Total banned:	1
   `- Banned IP list:	203.0.113.45
```

Het adres `203.0.113.45` krijgt nu gedurende `bantime` geen toegang meer tot poort 22. Na `sudo fail2ban-client set sshd unbanip 203.0.113.45` verdwijnt het IP weer uit `Banned IP list`.

## Veelvoorkomende fouten

- `Have not found any log file for sshd jail` of `No file(s) found for glob`: op Debian 12 en kale Ubuntu 24.04-installaties is `rsyslog` vaak niet geinstalleerd, waardoor `/var/log/auth.log` ontbreekt. Oplossing: installeer `python3-systemd` en zet `backend = systemd` in `/etc/fail2ban/jail.local`.
- Wijzigingen in `/etc/fail2ban/jail.conf` raakten kwijt na `apt upgrade`: gebruik altijd `jail.local` of `/etc/fail2ban/jail.d/*.local`.
- Eigen SSH-poort gewijzigd in `sshd_config` (bijvoorbeeld naar 2222), maar `port = ssh` laten staan in `jail.local`: Fail2ban blokkeert dan poort 22 in plaats van 2222. Pas `port` in `[sshd]` aan.
- Jezelf buitengesloten tijdens testen: voeg je beheersubnet toe aan `ignoreip` en test vanaf een apart test-IP. Ben je toch geblokkeerd, herstel via de VM-console met `fail2ban-client set sshd unbanip <IP>`.
- Gedeeld NAT-IP geblokkeerd: als tientallen medewerkers achter een enkel kantoor-IP zitten en een verkeerde sleutel of wachtwoord herhalen, blokkeert Fail2ban het hele kantoor-IP tenzij dat adres in `ignoreip` staat.

## Controle achteraf

- Controleer met `systemctl is-active fail2ban` dat de service draait.
- Controleer met `sudo fail2ban-client status sshd` dat de `sshd`-jail actief is en gekoppeld aan het journal of logbestand.
- Controleer met `sudo nft list tables` of `sudo iptables -S` dat Fail2ban zijn firewalltabel of chain zonder fouten heeft aangemaakt.
- Test bij voorkeur vanaf een niet-gewhitelist test-IP of na `maxretry` pogingen daadwerkelijk een ban volgt, en voer daarna `unbanip` uit.

## Waarschuwingen

> [!WAARSCHUWING] Fail2ban is een aanvullende maatregel en vervangt nooit goede SSH-hardening. Schakel wachtwoordlogin uit (`PasswordAuthentication no`), gebruik SSH-sleutels, verbied directe root-login (`PermitRootLogin no`) en beperk poort 22 in de firewall waar mogelijk tot beheernetwerken of VPN.

> [!LET OP] Zet alleen vertrouwde, vaste IP-adressen of interne beheersubnetten in `ignoreip`. Gebruik geen dynamische thuisadressen zonder VPN en houd bij testen altijd consoletoegang achter de hand.

> [!VERIFIEER] Controleer op jouw versie van Ubuntu of Debian welke `banaction` standaard aanwezig is in `/etc/fail2ban/action.d/` (bijvoorbeeld `nftables-multiport` of `nftables`) en of de journal-match op Ubuntu overeenkomt met `ssh.service` versus `sshd.service`; test dit altijd met `sudo fail2ban-regex systemd-journal /etc/fail2ban/filter.d/sshd.conf`.

---
id: linux-reverse-proxy-nginx-certbot
title: Nginx als reverse proxy met HTTPS via Certbot (Let's Encrypt)
category: linux
subcategory: Webserver
description: Een lokale webapplicatie via nginx als reverse proxy ontsluiten op poort 80 en 443 met juiste proxy-headers en automatische TLS-certificaten via Certbot en Let's Encrypt.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12
version: Ubuntu Server 22.04/24.04 LTS en Debian 12 (pakketten nginx, certbot en python3-certbot-nginx)
difficulty: gevorderd
tech: [Linux, nginx, Certbot, Let's Encrypt, TLS, HTTP]
tags: [nginx, reverse proxy, proxy_pass, certbot, letsencrypt, let's encrypt, https, tls, ssl, certificaat, certificate, acme, http-01, renew, server block, sites-available, sites-enabled, x-forwarded-for, x-forwarded-proto, 502 bad gateway, poort 443]
wp: [B1-K2-W1, B1-K3-W1, B1-K3-W2, P2-K2-W1]
related: [linux-webserver-apache-nginx, reverse-proxy-load-balancing-concept, tls-certificaten-openssl, pki-certificaten-uitleg, certificaat-ssl-fouten-diagnosepad, linux-ufw-firewall]
rights: Root of sudo vereist voor nginx-configuratie, Certbot en firewallregels
status: official
errorcodes: [502 Bad Gateway, 504 Gateway Time-out, 413 Request Entity Too Large, Challenge failed, configuration file test failed]
source: nginx Reverse Proxy documentatie | https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/ | official | niet live gecontroleerd (2026-12)
source: Certbot documentatie (EFF) | https://eff-certbot.readthedocs.io/en/latest/ | official | niet live gecontroleerd (2026-12)
source: Let's Encrypt documentatie | https://letsencrypt.org/docs/ | official | niet live gecontroleerd (2026-12)
---

## Doel

Veel webapplicaties (zoals Node.js, Python, Go of Docker-containers) draaien intern op een lokale poort zoals `127.0.0.1:8080` zonder eigen TLS-afhandeling. Door `nginx` ervoor te plaatsen als reverse proxy handel je HTTPS (TLS-terminatie) centraal af op poort 443, kun je meerdere domeinen op een server draaien en verstuur je de juiste client-headers naar de achterliggende applicatie. Met `Certbot` vraag je via het ACME-protocol automatisch gratis TLS-certificaten aan bij Let's Encrypt en verleng je ze zonder handwerk.

## Wanneer gebruik je dit?

- Je wilt een lokale webdienst of container op poort 8080 of 3000 veilig via HTTPS bereikbaar maken op een publiek domein zoals `app.voorbeeld.nl`.
- Je wilt meerdere webapplicaties op een enkele server scheiden op basis van domeinnaam (`server_name`).
- Je wilt automatische certificaatverlenging instellen zodat HTTPS-certificaten niet ongemerkt verlopen.

## Voorwaarden voor Certbot met HTTP-01

Voordat Certbot een geldig certificaat kan aanvragen via de standaard HTTP-01-validatie moet aan vier voorwaarden zijn voldaan:

1. Een publiek DNS `A`-record (en eventueel `AAAA`-record voor IPv6) voor `app.voorbeeld.nl` wijst naar het publieke IP-adres van deze server (bijvoorbeeld `198.51.100.25`).
2. TCP-poort 80 en 443 zijn bereikbaar vanaf internet (zowel op de edge-firewall/NAT als in de lokale firewall zoals `ufw`). Poort 80 blijft nodig voor de HTTP-01-challenge en de redirect naar HTTPS.
3. De achterliggende applicatie draait lokaal op `127.0.0.1:8080` en reageert op `curl -I http://127.0.0.1:8080`.
4. Het domein is een echte publieke domeinnaam. Voor interne namen zoals `.local` of niet-publieke servers zonder DNS-01 werkt Let's Encrypt HTTP-01 niet; daarvoor gebruik je een interne CA (zoals AD CS) of DNS-01-validatie.

## Procedure

### Stap 1: nginx, Certbot en firewall voorbereiden

Installeer `nginx` en de Certbot-plugin voor nginx, en open poort 80 en 443 in `ufw`:

```bash change admin
sudo apt update
sudo apt install nginx certbot python3-certbot-nginx
sudo ufw allow 'Nginx Full'
```

### Stap 2: Reverse proxy serverblok aanmaken

Maak een nieuw serverblok aan in `/etc/nginx/sites-available/app.voorbeeld.nl`. Stel eerst poort 80 in; Certbot voegt in stap 3 automatisch het HTTPS-blok (poort 443) en de redirect toe:

```text change admin
server {
    listen 80;
    listen [::]:80;
    server_name app.voorbeeld.nl;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Activeer het serverblok via een symlink in `sites-enabled`, test de configuratie en herlaad nginx:

```bash change admin
sudo ln -s /etc/nginx/sites-available/app.voorbeeld.nl /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Test eerst of de proxy over HTTP werkt voordat je Certbot start (alleen lezen):

```bash safe
curl -I http://app.voorbeeld.nl
```

### Stap 3: TLS-certificaat aanvragen en verlenging testen

Test bij voorkeur eerst met `--staging` (testcertificaat, geen productie-ratelimits) of vraag direct het productiecertificaat aan:

```bash change admin
# Optioneel eerst proefdraaien tegen de Let's Encrypt staging-omgeving
sudo certbot --nginx --staging -d app.voorbeeld.nl

# Productiecertificaat aanvragen en nginx automatisch configureren voor HTTPS + redirect
sudo certbot --nginx -d app.voorbeeld.nl
```

Controleer direct of de automatische verlenging werkt met `--dry-run` en bekijk de geinstalleerde certificaten en systemd-timer (alleen lezen):

```bash safe admin
sudo certbot renew --dry-run
sudo certbot certificates
systemctl list-timers --all | grep certbot
```

## Belangrijkste richtlijnen en opties

| Onderdeel | Betekenis |
|---|---|
| `proxy_pass http://127.0.0.1:8080` | Stuurt binnenkomende verzoeken door naar de lokale backend-applicatie |
| `proxy_http_version 1.1` | Gebruikt HTTP/1.1 richting de backend (beter voor keepalive en WebSockets) |
| `proxy_set_header Host $host` | Geeft de oorspronkelijke domeinnaam door zodat de backend juiste links bouwt |
| `X-Real-IP` en `X-Forwarded-For` | Geven het echte bron-IP van de bezoeker door aan de applicatielogs |
| `X-Forwarded-Proto $scheme` | Vertelt de backend dat de client oorspronkelijk via `https` verbond |
| `nginx -t` | Controleert alle nginx-configuraties op syntaxfouten voor je herlaadt |
| `certbot --nginx -d DOMEIN` | Vraagt het certificaat aan en past het bijbehorende nginx-serverblok automatisch aan |
| `certbot renew --dry-run` | Simuleert certificaatverlenging zonder echte bestanden te overschrijven |

Heeft de achterliggende applicatie WebSockets nodig, voeg dan in het `location /`-blok extra regels toe voor `proxy_set_header Upgrade $http_upgrade;` en `proxy_set_header Connection "upgrade";`.

## Voorbeeld en voorbeelduitvoer

Na het voltooien van stap 3 test je de HTTP-naar-HTTPS-redirect, de HTTPS-status en de geldigheid van het certificaat:

```bash safe
curl -I http://app.voorbeeld.nl
curl -I https://app.voorbeeld.nl
openssl s_client -connect app.voorbeeld.nl:443 -servername app.voorbeeld.nl </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -dates
```

Voorbeelduitvoer (datums en versienummers verschillen per systeem):

```text output
HTTP/1.1 301 Moved Permanently
Server: nginx
Location: https://app.voorbeeld.nl/

HTTP/2 200
server: nginx
content-type: text/html; charset=utf-8

subject=CN = app.voorbeeld.nl
issuer=C = US, O = Let's Encrypt, CN = R11
notBefore=Dec  1 08:15:00 2026 GMT
notAfter=Mar  1 08:14:59 2027 GMT
```

Let's Encrypt-certificaten zijn doorgaans 90 dagen geldig; de systemd-timer van Certbot vernieuwt ze automatisch wanneer er minder dan 30 dagen over zijn.

## Veelvoorkomende fouten

- `502 Bad Gateway`: nginx is bereikbaar, maar de backend op `127.0.0.1:8080` draait niet of luistert op een andere poort. Controleer met `sudo ss -tlnp` en `sudo tail -n 30 /var/log/nginx/error.log`. Op RHEL/Rocky kan ook SELinux de proxyverbinding blokkeren (`setsebool -P httpd_can_network_connect on`).
- `504 Gateway Time-out`: de backend reageert niet binnen de standaard time-out van 60 seconden. Controleer de backend-logs of verhoog zo nodig `proxy_read_timeout` in het `location`-blok.
- `Challenge failed` bij Certbot: poort 80 wordt geblokkeerd door een firewall of router, of het publieke `A`- of `AAAA`-record wijst naar een verkeerd IP-adres. Een veelgemaakte fout is het aanpassen van alleen het IPv4 `A`-record terwijl een oud IPv6 `AAAA`-record nog naar een andere server wijst (Let's Encrypt kiest IPv6 als dat aanwezig is).
- `413 Request Entity Too Large`: nginx begrenst uploads standaard op 1 MB (`client_max_body_size 1m`). Verhoog deze waarde in het `server`-blok als gebruikers grotere bestanden moeten uploaden.
- `nginx: configuration file /etc/nginx/nginx.conf test failed`: vaak een ontbrekende puntkomma `;` of een dubbele `server_name`. Lees het exacte regelnummer in de uitvoer van `sudo nginx -t`.
- Rate-limit bereikt bij Let's Encrypt: na te veel mislukte of herhaalde productieaanvragen weigert Let's Encrypt tijdelijk nieuwe aanvragen. Gebruik tijdens testen altijd eerst `--staging`.

## Controle achteraf

- `sudo nginx -t` eindigt met `syntax is ok` en `test is successful`.
- `curl -I http://app.voorbeeld.nl` geeft een `301` redirect naar `https://app.voorbeeld.nl/`.
- `curl -I https://app.voorbeeld.nl` geeft `200 OK` zonder certificaatfout.
- `sudo certbot renew --dry-run` meldt dat alle gesimuleerde verlengingen slagen.
- `sudo ss -tlnp` bevestigt dat de backend-applicatie alleen op `127.0.0.1:8080` luistert en niet rechtstreeks op `0.0.0.0:8080`.

## Waarschuwingen

> [!WAARSCHUWING] Bind de achterliggende applicatie op `127.0.0.1` in plaats van `0.0.0.0` (of scherm de backend-poort af in de firewall). Anders kunnen gebruikers de reverse proxy en HTTPS omzeilen door direct naar poort 8080 te verbinden.

> [!TIP] Bewaar een aparte back-up van je nginx-serverblokken en documenteer in je beheerdocumentatie welke domeinen via Certbot worden verlengd. Voeg desgewenst ook extra security-headers (zoals HSTS) toe nadat HTTPS volledig stabiel werkt.

> [!VERIFIEER] EFF beveelt op Ubuntu vaak installatie van Certbot via `snap` aan voor de nieuwste versie, terwijl `apt install certbot python3-certbot-nginx` via de Ubuntu/Debian-pakketbronnen werkt. Ook kan de timer-naam daardoor verschillen (`certbot.timer` versus `snap.certbot.renew.timer`). Controleer welke installatiemethode bij jouw omgeving past.

---
id: linux-systemd-resolved-dns-hosts
title: DNS-resolutie op Linux: systemd-resolved, resolvectl en /etc/hosts
category: linux
subcategory: Netwerk
description: Naamresolutie op Ubuntu en Debian begrijpen, configureren en troubleshooten met systemd-resolved, resolvectl, /etc/resolv.conf, /etc/hosts en /etc/nsswitch.conf.
kind: troubleshooting
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12 (optioneel systemd-resolved)
version: Ubuntu 22.04/24.04 LTS (systemd-resolved standaard actief met stub 127.0.0.53); Debian 12 gebruikt standaard /etc/resolv.conf tenzij systemd-resolved geinstalleerd is
difficulty: gemiddeld
tech: [Linux, systemd-resolved, DNS, resolvectl, Netplan]
tags: [systemd-resolved, resolvectl, resolv.conf, stub resolver, 127.0.0.53, etc/hosts, hosts, nsswitch.conf, dns, dns cache legen, flush-caches, split dns, search domain, naamresolutie, temporary failure in name resolution, dig, getent]
wp: [B1-K1-W1, B1-K2-W1, B1-K2-W2]
related: [linux-netwerk-ip-ss-netplan, nslookup-dig, dns-werkt-niet-diagnosepad, dns-resolving-proces, dns-cache-legen-windows, linux-curl-wget-netwerk-cli]
rights: Status opvragen en naamresolutie testen kan zonder rechten; cache legen en configuratie wijzigen vereist sudo
status: official
errorcodes: [Temporary failure in name resolution, Name or service not known, NXDOMAIN, SERVFAIL, Connection timed out]
source: systemd-resolved.service(8) man-pagina | https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html | official | niet live gecontroleerd (2026-12)
source: resolvectl(1) man-pagina | https://www.freedesktop.org/software/systemd/man/latest/resolvectl.html | official | niet live gecontroleerd (2026-12)
source: hosts(5) man-pagina | https://man7.org/linux/man-pages/man5/hosts.5.html | official | niet live gecontroleerd (2026-12)
source: nsswitch.conf(5) man-pagina | https://man7.org/linux/man-pages/man5/nsswitch.conf.5.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Op moderne Ubuntu-servers staat in `/etc/resolv.conf` niet langer rechtstreeks het IP-adres van je DNS-server, maar `nameserver 127.0.0.53`. Dat adres is de lokale stub-resolver van `systemd-resolved`, die DNS-verzoeken cachet, per netwerkinterface of VPN-tunnel (split-DNS) routeert en samenwerkt met Netplan, `/etc/hosts` en `/etc/nsswitch.conf`. Dit artikel legt de hele keten uit, geeft een diagnosepad voor DNS-storingen en laat zien hoe je DNS-cache leegt en instellingen blijvend aanpast.

## Wanneer gebruik je dit?

- Een Linux-server kan wel een IP-adres pingen, maar geeft `Temporary failure in name resolution` bij een hostnaam.
- Je hebt een DNS-record gewijzigd en wilt de lokale DNS-cache op Ubuntu legen.
- `dig` geeft een ander IP-adres terug dan `ping` of `curl` (vaak door een regel in `/etc/hosts` of mDNS).
- Je wilt interne domeinnamen via een interne DNS-server of VPN-interface laten oplossen (split-DNS).

## Hoe naamresolutie op Linux werkt

Wanneer een programma (zoals `curl`, `ssh` of `ping`) een hostnaam wil vertalen naar een IP-adres, volgt de systeembibliotheek de volgorde in `/etc/nsswitch.conf` bij de regel `hosts:`:

1. `files`: controleert eerst `/etc/hosts`. Staat de naam daar, dan wordt dat IP direct teruggegeven.
2. `resolve` of `dns`: vraagt de naam op via `systemd-resolved` of via de nameserver in `/etc/resolv.conf` (op Ubuntu standaard `127.0.0.53`).
3. `systemd-resolved` kijkt in zijn lokale cache en stuurt de query anders door naar de DNS-server van de bijbehorende netwerkinterface (uit DHCP, Netplan of VPN) of de globale DNS-instelling.

| Mode van `/etc/resolv.conf` | Waar het bestand naar wijst | Gedrag |
|---|---|---|
| Stub-mode (standaard Ubuntu) | Symlink naar `/run/systemd/resolve/stub-resolv.conf` | Bevat `127.0.0.53`; alle queries gaan via `systemd-resolved` (met cache en split-DNS) |
| Uplink-mode | Symlink naar `/run/systemd/resolve/resolv.conf` | Bevat de echte upstream DNS-servers die `systemd-resolved` kent (handig voor bepaalde containers) |
| Statisch bestand | Gewoon bestand `/etc/resolv.conf` (geen symlink) | Handmatig of door een andere tool beheerd; `systemd-resolved` past het niet aan |

## Diagnosepad bij DNS-problemen

Doorloop deze stappen in volgorde bij naamresolutieproblemen:

1. **Test netwerk zonder DNS**: voer `ping -c 2 10.10.1.10` (of extern `9.9.9.9`) uit. Werkt het IP niet, dan is het een netwerk- of routingprobleem en geen DNS-probleem. Werkt het IP wel, ga naar stap 2.
2. **Controleer welke resolver actief is**: bekijk `ls -l /etc/resolv.conf` en `systemctl status systemd-resolved --no-pager`. Wijst `/etc/resolv.conf` naar `stub-resolv.conf` terwijl `systemd-resolved` gestopt is, start de dienst dan opnieuw.
3. **Controleer geconfigureerde DNS-servers en domeinen**: draai `resolvectl status`. Controleer of de juiste DNS-server en zoekdomeinen bij de actieve interface (zoals `ens192`) staan.
4. **Vergelijk systeemresolutie met directe DNS**: vergelijk `getent hosts srv-db01.contoso.local` (gebruikt `/etc/hosts` + systeemresolver), `resolvectl query srv-db01.contoso.local` (via `systemd-resolved`) en `dig @10.10.1.10 srv-db01.contoso.local +short` (direct tegen de DNS-server).
   - Geeft `dig @10.10.1.10` wel het goede antwoord maar `resolvectl query` niet: controleer de interface-DNS, split-DNS-domeinen of leeg de cache.
   - Geeft `getent hosts` een oud IP terwijl `dig` het nieuwe IP geeft: er staat waarschijnlijk een verouderde regel in `/etc/hosts`.
   - Geeft ook `dig @10.10.1.10` een time-out: controleer of UDP/TCP-poort 53 naar de DNS-server niet door een firewall wordt geblokkeerd.

## Inspecteren en testen

Alle onderstaande diagnosecommando's zijn alleen lezen:

```bash safe
# Controleer of /etc/resolv.conf een symlink is en wat erin staat
ls -l /etc/resolv.conf
cat /etc/resolv.conf

# Bekijk de opzoekvolgorde in nsswitch.conf
grep '^hosts:' /etc/nsswitch.conf

# Bekijk actieve DNS-servers per interface, zoekdomeinen en DNSSEC-status
resolvectl status

# Bekijk cachestatistieken (hits, misses en huidige grootte)
resolvectl statistics

# Test naamresolutie via systemd-resolved en via volledige systeemvolgorde (incl. /etc/hosts)
resolvectl query srv-db01.contoso.local
getent hosts srv-db01.contoso.local

# Bevraag een specifieke DNS-server rechtstreeks (slaat /etc/hosts en lokale cache over)
dig @10.10.1.10 srv-db01.contoso.local +short
```

## DNS-cache legen en configuratie aanpassen

Lokale DNS-cache van `systemd-resolved` direct legen (wijzigt de runtime-cache):

```bash change admin
sudo resolvectl flush-caches
```

Een lokale naamkoppeling vastleggen in `/etc/hosts` (alleen voor lokale overrides, noodherstel of kleine labs; niet als vervanging van DNS op grote netwerken):

```text change admin
127.0.0.1       localhost
127.0.1.1       srv-web01.contoso.local srv-web01
10.10.20.30     srv-db01.contoso.local srv-db01
```

Globale DNS- of split-DNS-instellingen blijvend vastleggen via een drop-in in `/etc/systemd/resolved.conf.d/dns.conf` (laat het originele `/etc/systemd/resolved.conf` ongemoeid):

```ini change admin
[Resolve]
DNS=10.10.1.10 10.10.1.11
FallbackDNS=9.9.9.9 1.1.1.1
Domains=~contoso.local
```

Op Ubuntu Server stel je interfacegebonden DNS-servers bij voorkeur in via Netplan (`/etc/netplan/*.yaml`). Gebruik een drop-in onder `/etc/systemd/resolved.conf.d/` vooral voor globale fallback-DNS of domeinroutering. Maak de map zo nodig aan en herstart `systemd-resolved`:

```bash change admin
sudo mkdir -p /etc/systemd/resolved.conf.d
sudo systemctl restart systemd-resolved
```

## Belangrijkste commando's en bestanden

| Onderdeel | Functie |
|---|---|
| `resolvectl status` | Toont globale DNS-instellingen en DNS-servers/domeinen per netwerkinterface |
| `resolvectl query NAAM` | Vraagt een record op via `systemd-resolved` en toont via welke interface het antwoord komt |
| `resolvectl flush-caches` | Leegt de lokale DNS-cache van `systemd-resolved` |
| `getent hosts NAAM` | Test exact dezelfde opzoekvolgorde als gewone applicaties (inclusief `/etc/hosts`) |
| `Domains=~contoso.local` | De tilde `~` maakt het een routing-only domein (split-DNS), zonder automatische suffix-aanvulling |
| `Domains=contoso.local` | Zonder tilde: zowel routingdomein als zoekdomein (korte naam `srv-db01` wordt aangevuld) |
| `/etc/nsswitch.conf` | Bepaalt de volgorde tussen `/etc/hosts` (`files`), mDNS en DNS |

## Voorbeeld en voorbeelduitvoer

Uitvoer van `resolvectl status` op een Ubuntu-server met interface `ens192` in het interne netwerk `contoso.local`. Voorbeelduitvoer (interface- en servernamen verschillen per systeem):

```text output
Global
         Protocols: -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported
  resolv.conf mode: stub

Link 2 (ens192)
    Current Scopes: DNS
         Protocols: +DefaultRoute -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported
Current DNS Server: 10.10.1.10
       DNS Servers: 10.10.1.10 10.10.1.11
        DNS Domain: contoso.local
```

Hieruit lees je direct af dat `/etc/resolv.conf` in `stub`-mode staat, dat interface `ens192` de standaardroute voor DNS is (`+DefaultRoute`), en dat queries worden doorgestuurd naar `10.10.1.10` met `10.10.1.11` als tweede DNS-server.

## Veelvoorkomende fouten

- Rechtstreeks `/etc/resolv.conf` bewerken terwijl het een symlink is naar `/run/systemd/resolve/stub-resolv.conf`: bij de volgende herstart of netwerkvernieuwing zijn je wijzigingen weer weg. Pas DNS altijd aan in Netplan, NetworkManager of `/etc/systemd/resolved.conf.d/`.
- `dig` geeft het juiste IP, maar `ping` of `curl` gaat naar een oud IP: `dig` en `nslookup` slaan `/etc/hosts` over. Controleer met `getent hosts <naam>` en `grep <naam> /etc/hosts` of er een oude handmatige regel is blijven staan.
- `.local`-domeinen lossen traag of niet op: het topleveldomein `.local` is officieel gereserveerd voor Multicast DNS (mDNS, RFC 6762). Als in `/etc/nsswitch.conf` `mdns4_minimal [NOTFOUND=return]` voor `dns` staat, stopt de opzoeking voor een intern Active Directory-domein op `.local` soms voordat unicast DNS wordt gevraagd.
- `Temporary failure in name resolution` nadat `systemd-resolved` is uitgeschakeld: als de dienst uit staat terwijl `/etc/resolv.conf` nog naar `127.0.0.53` wijst, beantwoordt niets de DNS-verzoeken. Herstel de dienst of vervang de symlink bewust door een werkende configuratie.
- Lokale DNS-server (zoals Bind9, dnsmasq of Pi-hole) faalt met `Address already in use` op poort 53: de stub-listener van `systemd-resolved` luistert op `127.0.0.53:53`. Controleer met `sudo ss -tulnp | grep :53`.

## Controle achteraf

- Controleer met `resolvectl status` dat de gewenste DNS-servers en domeinen bij de juiste interface staan.
- Controleer na `sudo resolvectl flush-caches` met `resolvectl statistics` dat de teller `Current Cache Size` weer laag of `0` is.
- Test zowel een interne naam (`getent hosts srv-db01.contoso.local`) als een externe naam (`resolvectl query example.com`).
- Herstart `systemd-resolved` (of herlaad Netplan) en controleer dat de DNS-instellingen behouden blijven.

## Waarschuwingen

> [!WAARSCHUWING] Verwijder `/etc/resolv.conf` niet zonder te weten welke netwerkdienst het beheert en zet het bestand niet zomaar op read-only (`chattr +i`) als workaround; dat verbergt configuratiefouten en breekt VPN- of DHCP-updates.

> [!TIP] Gebruik `getent hosts <hostnaam>` als je wilt testen wat applicaties werkelijk terugkrijgen inclusief `/etc/hosts`, en gebruik `dig @<dns-ip> <hostnaam>` als je de DNS-server zelf los van de lokale host wilt testen.

> [!VERIFIEER] Op een standaard Debian 12-installatie is `systemd-resolved` niet standaard geinstalleerd en wordt `/etc/resolv.conf` vaak beheerd door `ifupdown`/`dhclient` of `NetworkManager`. Controleer daarom altijd eerst met `ls -l /etc/resolv.conf` en `systemctl status systemd-resolved` welke DNS-beheerder op jouw server actief is.
