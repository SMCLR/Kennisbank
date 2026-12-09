---
id: mutual-tls-mtls-concept
title: Mutual TLS (mTLS): server én client laten zich identificeren met een certificaat
category: netwerken
subcategory: TLS en certificaten
description: Legt uit hoe bij mutual TLS ook de client een certificaat toont, waarvoor dat wordt gebruikt (API's, apparaten, service-to-service) en wat er bij de inrichting en het oplossen van fouten bij komt kijken.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, TLS, Certificaten, Beveiliging]
tags: [mtls, mutual-tls, clientcertificaat, pki, api-beveiliging, service-mesh, certificaatintrekking, handshake, zero-trust]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 8446 | https://datatracker.ietf.org/doc/html/rfc8446 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe systemen elkaar met certificaten kunnen herkennen, zonder wachtwoorden of API-sleutels.

## Gewone TLS en mTLS

- **Gewone TLS:** alleen de server toont een certificaat. De client weet met wie hij praat, de server weet niet wie de client is (dat gebeurt later, bijvoorbeeld met een wachtwoord).
- **mTLS:** de server vraagt tijdens de handshake ook om een **clientcertificaat** en controleert dat tegen een vertrouwde CA.

## Toepassingen

| Toepassing | Voorbeeld |
| --- | --- |
| API's tussen organisaties | Een bank of overheidskoppeling die alleen bekende partijen toelaat |
| Apparaten | IoT-apparaten die zich bij een platform aanmelden |
| Service-to-service | Microservices in een service mesh |
| Beheertoegang | Alleen beheerde apparaten met een certificaat mogen de beheeromgeving in |

## Aandachtspunten

- **PKI nodig:** uitgeven, vernieuwen en intrekken van clientcertificaten moet geregeld zijn.
- **Intrekken:** een gestolen of verloren certificaat moet snel ongeldig gemaakt kunnen worden (CRL of OCSP, of kortlevende certificaten).
- **TLS-inspectie:** een proxy die TLS openbreekt, verbreekt ook mTLS. Sluit deze verbindingen uit van inspectie.

## Troubleshooten

```bash
openssl s_client -connect api.example.nl:443 -servername api.example.nl \
  -cert client.crt -key client.key </dev/null
```

Meldingen als `certificate required` of `unknown ca` wijzen op een ontbrekend of niet-vertrouwd clientcertificaat.

## Controle achteraf

- Een verzoek zonder clientcertificaat wordt geweigerd, met een geldig certificaat geaccepteerd.
---
id: fail2ban-ssh-bruteforce-blokkeren
title: Brute-force-aanvallen op SSH tegenhouden met fail2ban
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Laat zien hoe je fail2ban installeert en een jail voor SSH instelt die IP-adressen na herhaalde mislukte inlogpogingen tijdelijk blokkeert, hoe je de status bekijkt en een adres weer vrijgeeft.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Netwerken, Linux, SSH, Beveiliging]
tags: [fail2ban, ssh, brute-force, jail, bantime, maxretry, firewall, ignoreip, logboek]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: fail2ban | https://github.com/fail2ban/fail2ban | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Linux-server met SSH van buiten beschermen tegen geautomatiseerde wachtwoordaanvallen.

## Installeren

```bash
sudo apt install fail2ban
```

## Jail instellen

Maak `/etc/fail2ban/jail.local` (pas `jail.conf` nooit zelf aan):

```ini
[DEFAULT]
bantime = 1h
findtime = 10m
maxretry = 5
ignoreip = 127.0.0.1/8 ::1 10.0.99.0/24

[sshd]
enabled = true
backend = systemd
```

- Na 5 mislukte pogingen binnen 10 minuten wordt het adres 1 uur geblokkeerd.
- `ignoreip`: het beheernetwerk wordt nooit geblokkeerd, zodat je jezelf niet buitensluit.

```bash
sudo systemctl enable --now fail2ban
sudo systemctl restart fail2ban
```

## Status en vrijgeven

```bash
sudo fail2ban-client status sshd
sudo fail2ban-client set sshd unbanip 203.0.113.50
```

## Belangrijker dan fail2ban

fail2ban vermindert ruis, maar de echte bescherming is:

- Inloggen met sleutels, wachtwoordinlog uit (`PasswordAuthentication no`).
- Geen inlog als root (`PermitRootLogin no`).
- SSH alleen bereikbaar vanaf bekende netwerken of via VPN.

## Controle achteraf

- `fail2ban-client status sshd` toont de jail als actief, en na een paar opzettelijk foute pogingen vanaf een testadres wordt dat adres geblokkeerd.
---
id: diagnosepad-printer-offline-netwerk
title: Diagnosepad: netwerkprinter staat offline
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan voor een netwerkprinter die als offline wordt getoond, met controles op het IP-adres van de printer, de printerpoort, WSD, SNMP-status en de printserver.
kind: troubleshooting
platform: Windows
difficulty: beginner
tech: [Netwerken, Printen, Troubleshooting]
tags: [printer-offline, printerpoort, ip-adres, wsd, snmp-status, printserver, print-spooler, diagnosepad, dhcp-reservering]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/troubleshoot/windows-server/printing/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een printer die "offline" toont weer werkend krijgen en de oorzaak vinden.

## Stap 1: is de printer zelf in orde?

- Staat de printer aan, zonder foutmelding op het scherm?
- Print een configuratiepagina en noteer het IP-adres.

## Stap 2: klopt het adres?

```powershell
Get-Printer -Name "MFP-Verdieping2" | Select-Object Name, PortName
Get-PrinterPort -Name "IP_10.10.30.15" | Select-Object Name, PrinterHostAddress
Test-NetConnection 10.10.30.15 -Port 9100
```

Wijkt het adres van de printer af van het adres in de poort, dan heeft de printer een nieuw adres gekregen via DHCP. Oplossing: een DHCP-reservering of vast adres, en de poort aanpassen.

## Stap 3: WSD-poort?

Staat de poort op WSD, vervang die door een Standard TCP/IP-poort met het vaste adres. WSD-poorten raken vaak "offline" na netwerkwijzigingen.

## Stap 4: SNMP-status

Windows vraagt de status van een TCP/IP-poort via SNMP op. Als de printer SNMP uit heeft of een andere community gebruikt, kan Windows hem als offline tonen terwijl printen wel werkt. Pas de SNMP-instellingen aan of zet de SNMP-statuscontrole in de poorteigenschappen uit.

## Stap 5: printserver

Bij een printserver: werkt printen vanaf de server zelf? Zo nee, ligt het tussen server en printer. Zo ja, controleer de verbinding van client naar server en herstart zo nodig de spooler:

```powershell
Restart-Service Spooler
```

## Controle achteraf

- Een testpagina komt uit, en de printer heeft een vast adres of een reservering.
---
id: diagnosepad-fileshare-traag
title: Diagnosepad: bestanden openen op een netwerkshare is traag
category: netwerken
subcategory: Troubleshooting
description: Een stappenplan om trage SMB-netwerkshares te onderzoeken, van netwerkverbinding en vertraging tot SMB-versie, DFS-verwijzingen, antivirus en serverbelasting.
kind: troubleshooting
platform: Windows
difficulty: gemiddeld
tech: [Netwerken, SMB, Windows, Troubleshooting]
tags: [fileshare-traag, smb, smb-signing, dfs, latency, antivirus, get-smbconnection, diagnosepad, prestaties]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/windows-server/storage/file-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bepalen of trage bestandstoegang aan het netwerk, het protocol of de server ligt.

## Stap 1: afbakenen

- Alle gebruikers of één? Eén locatie of overal? Alle bestanden of bepaalde soorten (grote Excel-bestanden, CAD)?
- Traag bij openen, bij opslaan of bij het bladeren door mappen?

## Stap 2: netwerk

```powershell
Test-NetConnection fileserver.corp.example.nl -Port 445
ping fileserver.corp.example.nl -n 20
```

- Vertraging boven een paar milliseconden op hetzelfde LAN is verdacht.
- SMB is gevoelig voor vertraging: veel kleine bestanden over een WAN-verbinding zijn altijd traag.

## Stap 3: SMB-verbinding

```powershell
Get-SmbConnection | Select-Object ServerName, ShareName, Dialect, NumOpens
```

- Dialect 3.x is goed. Een oud dialect (2.0 of lager) wijst op oude apparatuur of instellingen.
- SMB-ondertekening en -versleuteling kosten rekenkracht; op oude hardware kan dat merkbaar zijn.

## Stap 4: DFS

Bij DFS-namespaces: controleer naar welke server de client wordt verwezen. Een verwijzing naar een server op een andere locatie maakt alles traag.

```powershell
dfsutil cache referral
```

## Stap 5: client en server

- Antivirus die elk geopend bestand scant, vooral bij grote bestanden.
- Schijf- en CPU-belasting van de server (Resourcebeheer, Prestatiemeter).
- Offline bestanden of synchronisatiesoftware op de client.

## Controle achteraf

- Meet de tijd om een vast testbestand te openen voor en na de maatregel.
