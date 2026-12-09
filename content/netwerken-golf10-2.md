---
id: upnp-risicos-automatische-poortopening
title: UPnP en NAT-PMP: wat automatische poortopening doet en waarom je het uitschakelt
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit hoe UPnP en NAT-PMP automatisch poorten openzetten op een router, welke risico's dat geeft en hoe je het controleert en uitschakelt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, NAT, UPnP, Firewall, Beveiliging]
tags: [upnp, nat-pmp, poortopening, router, firewall, nat, ssdp, port-mapping, risico, ingress]
wp: [B1-K1-W1, P2-K2-W1, B1-K3-W1]
related: [port-forwarding-nftables-dnat-hairpin, arp-nat-pat-uitleg, zero-trust-netwerk-concept]
status: general
errorcodes: []
source: IETF RFC-standaarden en netwerkdiagnostiekdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een router apparaten toestaat zelf poorten open te zetten, en waarom dat in een bedrijfsnetwerk meestal niet wenselijk is.

## Werking

- **UPnP IGD** (Internet Gateway Device): een apparaat stuurt via SSDP een verzoek naar de router om een poort naar zichzelf door te sturen.
- **NAT-PMP** en **PCP**: vergelijkbare protocollen, vaak van Apple en de IETF.

Het resultaat is een NAT-regel die door een apparaat is aangevraagd, zonder dat een beheerder dat heeft goedgekeurd.

## Risico's

- Malware of een kwetsbare app kan zelf een poort openzetten naar het internet.
- De regels blijven soms staan nadat de app is verwijderd.
- Een bedrijfsfirewall verliest overzicht: niemand weet welke poorten open staan.

## Controle en uitschakelen

1. Bekijk op de router de lijst met UPnP-mappings (de naam verschilt per fabrikant).
2. Schakel UPnP uit in de routerinstellingen, of zet het alleen aan op een apart gastnetwerk.
3. Zet vaste poortdoorstuur-regels handmatig in met een naam en een beheerder die ze beoordeelt.

Op een Linux-router met nftables kun je controleren welke DNAT-regels bestaan:

```bash
sudo nft list ruleset | grep -i dnat
```

## Controle achteraf

- Controleer na het uitschakelen dat de UPnP-lijst leeg blijft als een app opnieuw wordt gestart.
- Scan vanaf buiten (met toestemming) of er onverwachte poorten open staan.
---
id: bash-netwerkcheck-script-dns-tcp-gateway
title: Bash-script voor een snelle netwerkcheck: gateway, DNS en TCP-poorten
category: netwerken
subcategory: Troubleshooting
description: Een uitlegbaar bash-script dat in één keer controleert of de gateway, DNS-resolutie en belangrijke TCP-poorten bereikbaar zijn, met duidelijke uitvoer per stap.
kind: script
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, Bash, DNS, TCP]
tags: [script, bash, netwerkcheck, dig, nc, gateway, tcp-poort, diagnose, ip-route, automatisering]
wp: [B1-K2-W1, P2-K2-W2, P2-K1-W3]
related: [netstat-ss, nslookup-dig, ping-tracert-pathping-traceroute]
status: general
errorcodes: []
source: IETF RFC-standaarden en netwerkdiagnostiekdocumentatie | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met één script in één keer de belangrijkste lagen van een Linux-werkstation controleren, zodat je niet elke stap handmatig hoeft te typen. Het script leest niets uit en verandert niets.

## Script

```bash
#!/usr/bin/env bash
# Snelle netwerkcheck: gateway, DNS en TCP-poorten. Verandert niets.
set -u

DOEL_DNS="www.example.com"
DOEL_HOST="www.example.com"
POORTEN="443 80"

GW=$(ip route | awk '/^default/ {print $3; exit}')
if [ -z "$GW" ]; then
  echo "FOUT: geen standaardgateway gevonden"
  exit 1
fi
echo "Gateway: $GW"
ping -c 2 -W 2 "$GW" >/dev/null 2>&1 && echo "OK: gateway bereikbaar" || echo "FOUT: gateway niet bereikbaar"

if dig +short "$DOEL_DNS" | grep -q .; then
  echo "OK: DNS lost $DOEL_DNS op"
else
  echo "FOUT: DNS lost $DOEL_DNS niet op"
fi

for p in $POORTEN; do
  if nc -z -w 3 "$DOEL_HOST" "$p" 2>/dev/null; then
    echo "OK: $DOEL_HOST:$p bereikbaar"
  else
    echo "FOUT: $DOEL_HOST:$p niet bereikbaar"
  fi
done
```

Installeer de benodigde tools eerst:

```bash
sudo apt install dnsutils netcat-openbsd
```

## Hoe lees je de uitvoer

- Faalt de gateway: het probleem zit in het lokale netwerk of de DHCP-configuratie.
- Lukt de gateway maar faalt DNS: controleer de DNS-server in `/etc/resolv.conf`.
- Lukt DNS maar faalt een poort: controleer de firewall of het pad naar de bestemming.

## Controle achteraf

- Voer het script uit op een werkend netwerk en controleer dat alle regels `OK` tonen.
- Ontkoppel de netwerkkabel en controleer dat de eerste regel `FOUT` meldt.
