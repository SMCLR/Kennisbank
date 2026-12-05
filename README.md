# Technical Reference

Statische, Nederlandstalige technische kennisbank voor IT Systems and Devices (Crebo 25606). Opzoeken van commando's, procedures en diagnosepaden voor Windows, Linux, netwerken, virtualisatie, databases, automatisering en security. Werkt zonder server, zonder account en zonder dependencies. De site is **alleen-lezen**: bezoekers kunnen lezen, zoeken, kopiëren en exporteren. Beheer loopt via de GitHub-repository; zie [SECURITY.md](SECURITY.md).

## Architectuur en waarom

| Keuze | Reden |
|---|---|
| Statische site (HTML, CSS, JavaScript) | Draait op elke webhost of direct vanaf schijf; geen onderhoud van een server. |
| Artikelen als Markdown met frontmatter in `content/` | Leesbaar, te bewerken in elke editor, goed te vergelijken in versiebeheer. |
| Build naar JSON (`data/articles.json`) en `data/articles.js` | JSON voor tools en tests; `window.KB_DATA` in `articles.js`. |
| `window.KB_DATA` via een gewoon `<script>` | Browsers blokkeren `fetch()` van lokale bestanden op `file://`. Een script-tag werkt wel, dus `index.html` openen is genoeg. |
| Geen backend, alleen-lezen | Er is geen server of database die bezoekers kunnen wijzigen. Inhoud verandert alleen via een commit in de repository. |
| Geen dependencies | Geen supply-chain-risico, geen `npm install`. Alleen Node.js voor build, server en tests. |
| `js/core.js` zonder DOM | Dezelfde code draait in de browser en in de tests (Node). |

Alle Markdown wordt naar HTML omgezet met escaping van alle invoer. Ruwe HTML in artikelen wordt nooit uitgevoerd; `javascript:`-links worden verwijderd.

## Mapstructuur

```
index.html        de applicatie (een pagina, hash-routes)
sw.js             service worker (network-first met cache-fallback)
manifest.webmanifest  web app manifest
css/app.css       stijlen (licht/donker, responsive)
js/core.js        kernlogica: parser, markdown, zoeken, import/export, routes
js/app.js         interface: navigatie, zoeken, artikelweergave, info en export
js/theme-init.js  zet het thema voordat de pagina tekent (geen flits)
content/          artikelen in Markdown (bron van waarheid)
data/             build-uitvoer: articles.json en articles.js
scripts/build.mjs bouwt data/ uit content/
scripts/serve.mjs kleine lokale server (alleen GET/HEAD, beveiligingsheaders)
scripts/scan-secrets.mjs  geheimenscanner (ook in CI)
.github/workflows/ci.yml  CI: geheimenscan, build en tests
docs/             IMPORT-SPEC.md en AUTHORING.md
examples/         voorbeeldbestanden voor import en schrijven
icons/            pictogrammen
tests/            node:test-tests
```

## Starten

- `npm start` start een lokale server op http://localhost:8080/ (`node scripts/serve.mjs 8080`).
- Of open `index.html` direct in de browser (`file://`). Dit werkt dankzij `window.KB_DATA`.

Vereist: Node.js 20 of nieuwer voor `npm start`, build en tests.

## Bouwen

`npm run build` leest alle `content/*.md`, valideert ze en schrijft `data/articles.json` en `data/articles.js`. De build faalt bij onder meer: ongeldige velden, dubbele slugs, verwijzingen naar niet-bestaande artikelen, en artikelen zonder bron die niet op `unverified` staan.

Na elke wijziging in `content/` opnieuw bouwen.

## Testen

`npm test` (`node --test tests/`). `npm run check` bouwt, test en draait de geheimenscan (`npm run scan`). De tests dekken zoeken, markdown en veiligheid, import/export-parsers (inclusief roundtrip), routes, data-integriteit en beveiliging (alleen-lezen, CSP, lokale server, geheimenscan). De data-tests lezen `data/articles.json` en voeren de build zelf uit als dat bestand ontbreekt. Ze falen zolang er geen of te weinig inhoud in `content/` staat. Stand 2026-12-05: 55 tests, 55 geslaagd.

## Deployment

Kopieer de map (zonder `tests/`, `scripts/`, `docs/`, `node_modules/`) naar een statische host nadat je `npm run build` hebt gedraaid. Er is geen serverlogica nodig.

- **Elke statische host**: upload de bestanden naar de webroot.
- **GitHub Pages**: commit inclusief `data/`, kies de branch en map in de repository-instellingen onder Pages.
- **IIS**: maak een site of virtuele map die naar de projectmap wijst. Controleer dat `.js`, `.json` en `.webmanifest` als MIME-type worden uitgeleverd.
- **nginx** (voorbeeld):

```nginx
server {
    listen 80;
    server_name kennisbank.example;
    root /var/www/technical-reference;
    index index.html;
    location / {
        try_files $uri $uri/ =404;
    }
}
```

Navigatie gebruikt hash-routes (`#/a/slug`), dus er is geen rewrite-regel nodig.

## Offline en PWA

Omdat alle gegevens in `data/articles.js` zitten en er geen backend is, werkt de kennisbank na het laden zonder netwerk zolang de bestanden beschikbaar zijn (lokaal geopend of in de cache van de browser). `sw.js` cachet bij installatie de app-shell (`index.html`, `css/app.css`, de scripts, `data/articles.js`, manifest en pictogram) en werkt daarna network-first: bij een verbinding komt altijd de nieuwste versie, zonder verbinding de laatst gecachete. `manifest.webmanifest` maakt installeren als app mogelijk. Beperkingen: een service worker werkt alleen via `https://` of `http://localhost`, niet via `file://`. Na een nieuwe build kan een browser een oude cache blijven tonen tot die ververst is.

## Artikelen toevoegen

- **Via `content/`** (aanbevolen voor vaste inhoud): maak een `.md`-bestand volgens [docs/AUTHORING.md](docs/AUTHORING.md), draai `npm run build`.
- In de browser kan niets worden toegevoegd, gewijzigd of verwijderd. `#/new` en `#/edit/<slug>` tonen alleen een melding.

## Import en export

Export kan via "Info en export" (`#/beheer`): alles als JSON, alles als Markdown, of één artikel als .md. Importeren in de browser bestaat niet meer. Het bestandsformaat ([docs/IMPORT-SPEC.md](docs/IMPORT-SPEC.md)) geldt nog voor bestanden in `content/` en voor de parsers in `js/core.js`.

## Privacy

Alles blijft lokaal. De applicatie heeft geen server, geen analytics en verstuurt geen gegevens. Alleen de gekozen stijl, zoekgeschiedenis en gelezen meldingen worden in de opslag van de eigen browser bewaard. Links naar externe bronnen openen in een nieuw tabblad met `noopener noreferrer`; dan geldt het privacybeleid van die site.

## Geimplementeerde functies (kernlogica in `js/core.js`)

- Zoeken met scoring op titel, tags, foutcodes, commando-inhoud, beschrijving en tekst; gedeeltelijke termen; synoniemen; filters op besturingssysteem, categorie, moeilijkheid, techniek en soort; markering van gevonden termen.
- Markdown met tabellen, callouts, inhoudsopgave, syntax highlighting en codeblok-badges (alleen lezen, wijzigt iets, destructief, admin, uitvoer).
- 11 categorieen (A t/m K) en 12 werkprocessen (B1, P2) als metadata.
- Verificatiestatus per artikel en per bron.
- Import en export (JSON, Markdown) met validatie en foutmeldingen.
- Hash-routing voor home, categorie, artikel, zoeken, werkproces en info/export.

In de interface (`js/app.js`):

- Zoekbalk met suggesties tijdens het typen, `Ctrl+K` om te focussen, resultatenpagina met filters en een melding bij "niets gevonden".
- Artikelpagina met metadata, inhoudsopgave, kopieerknop per codeblok, bronnen, gerelateerde artikelen en tags.
- Zeven wisselbare website-stijlen (Klassiek, Middernacht, Oceaan, Bos, Sering, Zonsondergang en Terminal), lokaal onthouden; responsive layout met uitschuifmenu op smalle schermen.
- Pagina "Info en export": status, export van alles als JSON of .md, en één artikel als .md.
- Meldingenbel met nieuwe artikelen, die elke minuut op nieuwe inhoud controleert.

## Bekende beperkingen

- Bronlinks zijn **niet** automatisch op bereikbaarheid of inhoud gecontroleerd. De build valideert alleen dat een URL met `http://` of `https://` begint. Een bron met `status: official` is door een mens of agent beoordeeld, niet door software gecontroleerd.
- Geen afbeeldingen of ruwe HTML in artikelen.
- Zoeken is een eenvoudige scoring in de browser, geen volledige zoekmachine; er is geen taalanalyse behalve het weghalen van accenten en een korte stopwoordenlijst.
- Syntax highlighting is een eenvoudige regex-highlighter en niet foutloos.
- Commando's zijn niet uitgevoerd of getest op een echt systeem door de build of tests.
- Inhoud kan verouderen; controleer commando's altijd tegen de documentatie van de gebruikte versie.

## Ontbrekende of niet-geverifieerde inhoud

Stand (2026-12-01): **1.471 artikelen** uit 79 Markdown-bestanden (`data/articles.json`: ~7,1 MB, `data/articles.js`: ~6,6 MB). Verificatiestatus: 439 `official`, 291 `practice`, 649 `general`, 92 `unverified`.

### Wat niet live gecontroleerd is

- **Niet elke bron-URL is live gecontroleerd.** `official` geeft aan dat de auteur de bron als officiële documentatie heeft aangemerkt; controleer links voor gebruik in lesmateriaal.
- Geen commando is op een echt systeem uitgevoerd. Voorbeelduitvoer is illustratief (fictieve namen en adressen).
- 339 artikelen bevatten een `[!VERIFIEER]`-melding bij een concreet twijfelpunt (zoals IOS-syntaxis per versie, `ForestMode`/`DomainMode`-waarden, Microsoft Graph-scopes en SKU-namen, TOPdesk-inrichtingsverschillen per organisatie, Proxmox/ESXi-flags, LAPS-vereisten en leveranciersspecifieke licentieregels).
- 92 artikelen hebben de status `unverified` (in de interface filterbaar op verificatiestatus).
- Nagerekend met Node: de subnetting/CIDR/VLSM-voorbeelden (netwerken en ontwerp) en de RAID-capaciteiten (8 x 4 TB).

### Artikelen per categorie

| Cat. | Categorie | Aantal | Belangrijkste onderwerpen |
|---|---|---:|---|
| A | Windows, clients en endpoints | 124 | CMD, PowerShell, ipconfig, DNS-cache, gpupdate/gpresult, sfc/DISM, DiskPart, BitLocker, register (`reg`), WinRE/`bcdedit`, `netsh`, `schtasks`, Defender, WSL 2, icacls, Event Viewer/wevtutil, services/processen, shares, robocopy, RDP, printerbeheer, `powercfg`, updates en troubleshooting |
| B | Windows Server en systeembeheer | 66 | AD DS, FSMO, AD Recycle Bin, AD Sites & Services, Kerberos/NTLM, `w32tm`, replicatie, DNS/forwarders, DHCP/failover, GPO/loopback/WMI, Server Core (`sconfig`), Storage Spaces, fileserver/AGDLP, DFS, WSUS, AD CS/PKI, RDS, WAC, Entra ID, Exchange Online, Intune, Azure, gMSA en serverdiagnose |
| C | Linux | 473 | Navigatie, find/grep, chmod/chown/POSIX ACL's, systemd-units/timers & journal, `tar`/`rsync`, `curl`/`wget`, `nftables`/`iptables`/ufw, AppArmor/SELinux, Fail2ban, gebruikers/sudo, netwerk/`systemd-resolved`, opslag/LVM/RAID/swap/OOM, pakketten (`apt`/`dnf`), SSH, cron, Nginx reverse proxy + Certbot, Apache en uitgebreide troubleshooting |
| D | Netwerken | 78 | OSI/TCP-IP, subnetting/CIDR, IPv6/SLAAC/DHCPv6, ARP/NAT/PAT, STP/RSTP, EtherChannel/LACP, HSRP/VRRP, firewalls/DMZ, OPNsense/pfSense, WireGuard/OpenVPN/IPsec, BGP/OSPF/RIP, MTU/MSS/PMTUD, PoE/UTP/glasvezel, DHCP/DNS, Wi-Fi/802.1X, SNMP, QoS, Wireshark en netwerkmonitoring |
| E | Virtualisatie en infrastructuur | 106 | Hyper-V (VM's, switches, VHDX, checkpoints, Replica/Cluster), VMware Workstation, vSphere/ESXi & PowerCLI, Proxmox VE (storage, netwerk, cluster, `vzdump`/PBS), KVM/`virsh`, Docker (netwerken, volumes, Dockerfile), Kubernetes, iSCSI/NAS/SAN, RAID 0/1/5/6/10 en troubleshooting |
| F | Applicatiebeheer en databases | 79 | SQL (basis, JOIN, subqueries/CTE's/window functions, DDL/DML, views/procedures/triggers, `EXPLAIN`, transacties), MySQL/MariaDB, SQL Server (`sqlcmd`), PostgreSQL (`psql`/`pg_dump`/`pg_hba`), SQLite, NoSQL (Redis/MongoDB), ERD, normalisatie, ODBC/JDBC, replicatie/HA, SQL-injectie, Docker, IIS, reverse proxy/load balancing, software-uitrol (`winget`/`msiexec`/Chocolatey/Intune) en licentiebeheer |
| G | Automatisering en scripting | 69 | PowerShell (basis, pipeline, modules/profielen, CSV/JSON/XML, CIM/WMI, foutafhandeling, remoting, logging, REST/JSON, secrets, Pester), Bash (basis, functies/arrays/`getopts`, `awk`/`sed`/`cut`, back-up), Python (`venv`/`requests`), regex, Git, Ansible, Terraform IaC en GitHub Actions CI/CD |
| H | Security en incidentrespons | 107 | CIA/least privilege, Zero Trust/segmentatie, CIS Benchmarks, OWASP Top 10, SPF/DKIM/DMARC, hashing & encryptie, PKI/TLS, MFA/Conditional Access, LAPS, EDR/XDR, Nmap, Windows Security Event IDs, Credential Guard/LSASS, UAC, SMB/NTLM-hardening, AD Tiering & Kerberoasting/AS-REP, PowerShell CLM/AMSI, GPO baselines, Exploit Protection, Linux PAM/faillock, sysctl, LUKS2, Capabilities, systemd-sandboxing, AIDE, ClamAV/rkhunter, Docker-hardening, Linux `auditd`, SIEM, incidentrespons en hersteltesten |
| I | Servicedesk en troubleshooting | 116 | Diagnosepaden voor netwerk, DNS/DHCP, domein, Outlook/mail, Teams, schijf vol, Windows Update, SSL/certificaten, RDP, corrupt gebruikersprofiel, printer, Wi-Fi, VPN en Microsoft 365; foutcodes, TOPdesk (meldingen 1e/2e lijn, SLA/statussen, kennisitems/SSP, wijzigingen, probleembeheer, Asset Management/CMDB, formulieren), ITIL 4 (Problem/KEDB, Service Request, Major Incident), SLA/KPI, escalatie, kennisartikelen en gebruikersinstructies |
| J | Ontwerp, documentatie en beheer | 54 | Requirements, ITIL 4 (Service Value System, 4 dimensies, Change Enablement, Release/Deployment, Continual Improvement/PDCA), HA/SLA-berekeningen, cloudmodellen (IaaS/PaaS/SaaS), IP/VLAN-plannen, 3-tier/collapsed core, netwerkdiagrammen & kabelplan, capaciteit/monitoring/alerting, OTAP-straat, AVG/GDPR, TCO, BCP/DRP, FAT/SAT/UAT-acceptatie, runbook/SOP, risicoanalyse, migratieplan, RFC en overdracht |
| K | Cisco | 199 | IOS/IOS-XE/NX-OS, CLI/console/ROMMON, switching (VLAN, trunking, DTP, STP, EtherChannel/LACP, Port Security, DHCP Snooping/DAI), routing (static/floating, inter-VLAN, OSPFv2/v3, EIGRP, BGP, HSRP/VRRP/GLBP, IP SLA), IPv6, ACL, NAT/PAT, DHCP-server/relay, SSH/AAA/RADIUS/TACACS+, SNMP/Syslog/SPAN, hardening en troubleshooting |
