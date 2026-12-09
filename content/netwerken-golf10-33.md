---
id: kubernetes-netwerkmodel-services-ingress
title: Het netwerkmodel van Kubernetes: pods, services, ingress en network policies
category: netwerken
subcategory: Virtualisatie
description: Legt uit hoe pods in Kubernetes adressen krijgen en elkaar bereiken, wat services en ingress doen, welke rol de CNI-plugin speelt en hoe network policies verkeer beperken.
kind: concept
platform: Kubernetes
difficulty: gevorderd
tech: [Netwerken, Kubernetes, Containers]
tags: [kubernetes, pod, service, clusterip, nodeport, loadbalancer, ingress, cni, network-policy]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Kubernetes-documentatie | https://kubernetes.io/docs/concepts/services-networking/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe verkeer naar en binnen een Kubernetes-cluster loopt, zodat je met ontwikkelaars over netwerkproblemen kunt praten.

## Uitgangspunten

- Elke **pod** krijgt een eigen IP-adres.
- Alle pods kunnen elkaar standaard bereiken, ook op andere nodes, zonder NAT.
- De **CNI-plugin** (bijvoorbeeld Calico of Cilium) regelt dat: adressen uitdelen en verkeer tussen nodes doorsturen.

## Services

Pods komen en gaan, dus hun adressen veranderen. Een **service** geeft een vast aanspreekpunt:

| Type | Bereikbaar vanaf |
| --- | --- |
| ClusterIP | Alleen binnen het cluster |
| NodePort | Vaste poort (30000–32767) op elke node |
| LoadBalancer | Extern adres via een load balancer van de cloud of een eigen oplossing |

Binnen het cluster vind je een service via DNS, bijvoorbeeld `web.productie.svc.cluster.local`.

## Ingress

Een **ingress**-controller (vaak nginx of een vergelijkbare proxy) ontvangt HTTP(S)-verkeer van buiten en stuurt het op basis van hostnaam en pad naar de juiste service. TLS-certificaten worden daar vaak beëindigd.

## Network policies

Standaard mag alles met alles praten. Met een **NetworkPolicy** beperk je dat, bijvoorbeeld: alleen pods met label `app: web` mogen de database op poort 5432 bereiken. Dat werkt alleen als de CNI-plugin policies ondersteunt.

## Veelvoorkomende vragen van netwerkbeheer

- Pod- en servicebereiken mogen niet overlappen met bestaande netwerken.
- Uitgaand verkeer van pods komt vaak naar buiten met het adres van de node (NAT); houd daar rekening mee in firewallregels.

## Controle achteraf

- Kun je uitleggen hoe een verzoek van internet via load balancer, ingress en service bij een pod aankomt?
---
id: hybride-cloudkoppeling-vpn-expressroute
title: On-premises koppelen aan de cloud: site-to-site VPN of een directe verbinding
category: netwerken
subcategory: Cloudnetwerken
description: Vergelijkt een site-to-site VPN over internet met een directe privéverbinding naar een cloudprovider (zoals ExpressRoute of Direct Connect) op kosten, prestaties, beschikbaarheid en inrichting.
kind: concept
platform: AWS, Azure, Google Cloud
difficulty: gemiddeld
tech: [Netwerken, Cloud, VPN, BGP]
tags: [hybride-cloud, site-to-site-vpn, expressroute, direct-connect, bgp, redundantie, latency, kosten, cloudkoppeling]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/azure/expressroute/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een passende koppeling adviseren tussen het eigen netwerk en een cloudomgeving.

## Opties

| | Site-to-site VPN | Directe verbinding |
| --- | --- | --- |
| Medium | Versleutelde tunnel over internet | Privéverbinding via een connectiviteitspartner of datacenter |
| Opzetten | Uren | Weken (bestellen, aansluiten) |
| Doorvoer | Beperkt door internetlijn en gateway | Vaste capaciteit, hoog |
| Vertraging | Wisselend (internet) | Voorspelbaar |
| Kosten | Laag | Hoger: poort, verbinding, partner |
| Versleuteling | Ingebouwd | Niet altijd standaard; eventueel apart toevoegen |

## Routering

Beide varianten gebruiken meestal **BGP** om netwerken uit te wisselen. Daardoor komen nieuwe cloudsubnetten automatisch bij on-premises bekend, en kan bij uitval automatisch worden omgeschakeld.

## Redundantie

- VPN: twee tunnels naar twee gateways (actief-actief), bij voorkeur over twee internetverbindingen.
- Directe verbinding: twee circuits, bij voorkeur via verschillende locaties, eventueel met een VPN als back-up.

## Keuzehulp

- Kleine omgeving, weinig verkeer, snel nodig: **VPN**.
- Veel verkeer (back-ups, data-analyse), gevoelig voor vertraging of eisen aan voorspelbaarheid: **directe verbinding**, met VPN als back-up.

## Let op

Plan de adresruimte vooraf: cloudnetwerken mogen niet overlappen met on-premises netwerken.

## Controle achteraf

- Schakel in een test de primaire verbinding uit en controleer dat het verkeer via de back-up verder gaat.
---
id: python-subnetcalculator-ipaddress
title: Een subnetcalculator in Python met de module ipaddress
category: netwerken
subcategory: Adressering
description: Een Python-script dat voor een opgegeven netwerk het netwerkadres, broadcastadres, bruikbare hosts en subnetmasker toont en het netwerk kan opsplitsen in kleinere subnetten, met alleen de standaardbibliotheek.
kind: script
platform: Python
difficulty: beginner
tech: [Netwerken, Python, IPv4, IPv6]
tags: [python, ipaddress, subnetcalculator, subnetten, cidr, broadcast, hosts, script, adressering]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Python-documentatie | https://docs.python.org/3/library/ipaddress.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel en foutloos subnetgegevens berekenen, en het script gebruiken om subnetten te controleren.

## Script

`subnet.py`:

```python
import ipaddress
import sys

def toon(netwerk_tekst, nieuw_prefix=None):
    net = ipaddress.ip_network(netwerk_tekst, strict=False)
    print(f"Netwerk:        {net.network_address}/{net.prefixlen}")
    if net.version == 4:
        print(f"Subnetmasker:   {net.netmask}")
        print(f"Broadcast:      {net.broadcast_address}")
    hosts = list(net.hosts()) if net.num_addresses <= 65536 else None
    if hosts:
        print(f"Eerste host:    {hosts[0]}")
        print(f"Laatste host:   {hosts[-1]}")
        print(f"Aantal hosts:   {len(hosts)}")
    else:
        print(f"Aantal adressen: {net.num_addresses}")
    if nieuw_prefix:
        print(f"\nOpgesplitst in /{nieuw_prefix}:")
        for sub in net.subnets(new_prefix=int(nieuw_prefix)):
            print(f"  {sub}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Gebruik: python subnet.py 192.168.10.0/24 [nieuw_prefix]")
        sys.exit(1)
    toon(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
```

## Gebruik

```bash
python subnet.py 192.168.10.77/26
python subnet.py 10.20.0.0/22 24
python subnet.py 2001:db8:abcd::/48 52
```

## Toelichting

- `strict=False` accepteert ook een hostadres en rekent het netwerk zelf uit.
- `hosts()` laat netwerk- en broadcastadres weg (behalve bij /31 en /32, volgens de standaard).
- Voor grote netwerken toont het script alleen het aantal adressen, om geen miljoenen adressen in het geheugen te zetten.

## Controle achteraf

- Vergelijk de uitvoer voor een paar subnetten met een handmatige berekening.
---
id: python-poortcheck-meerdere-hosts
title: Python-script: TCP-poorten op meerdere hosts controleren
category: netwerken
subcategory: Troubleshooting
description: Een Python-script dat voor een lijst hosts en poorten controleert of een TCP-verbinding lukt, met time-out, parallelle uitvoering en een overzichtelijke tabel als uitvoer.
kind: script
platform: Python
difficulty: gemiddeld
tech: [Netwerken, Python, TCP]
tags: [python, socket, poortcheck, tcp, bereikbaarheid, concurrent-futures, time-out, script, monitoring]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Python-documentatie | https://docs.python.org/3/library/socket.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een firewallwijziging of migratie snel controleren of alle diensten nog bereikbaar zijn.

## Script

`poortcheck.py`:

```python
import socket
from concurrent.futures import ThreadPoolExecutor

CONTROLES = [
    ("fileserver.intern", 445),
    ("dc01.intern", 389),
    ("dc01.intern", 88),
    ("web.intern", 443),
    ("db.intern", 5432),
]
TIMEOUT = 3

def controleer(doel):
    host, poort = doel
    try:
        with socket.create_connection((host, poort), timeout=TIMEOUT):
            return host, poort, "OPEN"
    except socket.timeout:
        return host, poort, "TIME-OUT"
    except ConnectionRefusedError:
        return host, poort, "GEWEIGERD"
    except socket.gaierror:
        return host, poort, "NAAM ONBEKEND"
    except OSError as fout:
        return host, poort, f"FOUT ({fout.strerror})"

with ThreadPoolExecutor(max_workers=20) as pool:
    resultaten = list(pool.map(controleer, CONTROLES))

for host, poort, status in resultaten:
    print(f"{host:<22} {poort:>5}  {status}")
```

## Betekenis van de uitkomsten

| Uitkomst | Betekenis |
| --- | --- |
| OPEN | Dienst luistert en is bereikbaar |
| GEWEIGERD | Host bereikbaar, maar niets luistert op de poort (of een actieve reject) |
| TIME-OUT | Geen antwoord: firewall laat het verkeer vallen, of host onbereikbaar |
| NAAM ONBEKEND | DNS kan de naam niet oplossen |

## Let op

- Dit test alleen TCP. Voor UDP-diensten (DNS, NTP) is een echte toepassingsvraag nodig.
- Gebruik het alleen op systemen die je mag testen.

## Controle achteraf

- Draai het script voor en na een wijziging en vergelijk de uitvoer.
---
id: bash-ping-sweep-subnet
title: Bash-script: een subnet afzoeken naar actieve hosts met ping
category: netwerken
subcategory: Troubleshooting
description: Een eenvoudig bash-script dat parallel alle adressen in een /24 pingt en de actieve hosts met hun naam toont, met uitleg over de beperkingen en het alternatief met nmap.
kind: script
platform: Linux
difficulty: beginner
tech: [Netwerken, Linux, Bash, ICMP]
tags: [ping-sweep, bash, subnet-scan, actieve-hosts, parallel, nmap-sn, icmp, inventarisatie, script]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/man8/ping.8.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel zien welke adressen in een subnet in gebruik zijn, bijvoorbeeld voordat je een vast adres uitdeelt.

## Script

`pingsweep.sh`:

```bash
#!/usr/bin/env bash
# Gebruik: ./pingsweep.sh 192.168.10
prefix="${1:?Geef de eerste drie octetten op, bijvoorbeeld 192.168.10}"

for i in $(seq 1 254); do
  (
    ip="$prefix.$i"
    if ping -c 1 -W 1 "$ip" > /dev/null 2>&1; then
      naam=$(getent hosts "$ip" | awk '{print $2}')
      echo "$ip ${naam:-}"
    fi
  ) &
done
wait
```

```bash
chmod +x pingsweep.sh
./pingsweep.sh 192.168.10 | sort -t . -k 4 -n
```

## Beperkingen

- Apparaten die ping blokkeren (zoals Windows met standaard firewall) worden gemist.
- Een adres dat niet reageert, is dus niet per se vrij. Controleer ook de ARP-tabel (`ip neigh`) en de DHCP-leases.

## Alternatief met nmap

```bash
sudo nmap -sn 192.168.10.0/24
```

In het lokale subnet gebruikt nmap ARP, zodat ook hosts die ping blokkeren worden gevonden.

## Let op

Scan alleen netwerken waarvoor je toestemming hebt.

## Controle achteraf

- Vergelijk de gevonden hosts met de IPAM-administratie en onderzoek onbekende adressen.
---
id: powershell-dns-vergelijken-meerdere-servers
title: PowerShell-script: DNS-antwoorden van meerdere servers vergelijken
category: netwerken
subcategory: DNS
description: Een PowerShell-script dat een lijst namen opvraagt bij meerdere DNS-servers en verschillen in antwoorden toont, handig bij migraties, replicatieproblemen en split-DNS.
kind: script
platform: Windows
difficulty: gemiddeld
tech: [Netwerken, DNS, PowerShell]
tags: [powershell, resolve-dnsname, dns-vergelijken, replicatie, migratie, split-dns, script, troubleshooting, dns-server]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/powershell/module/dnsclient/resolve-dnsname | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel vaststellen of alle DNS-servers hetzelfde antwoord geven, bijvoorbeeld na een wijziging of bij een vermoeden van replicatieproblemen.

## Script

`Compare-Dns.ps1`:

```powershell
param(
    [string[]]$Namen = @("www.example.nl", "intranet.corp.example.nl", "mail.example.nl"),
    [string[]]$Servers = @("10.0.0.10", "10.0.0.11", "9.9.9.9"),
    [string]$Type = "A"
)

$resultaten = foreach ($naam in $Namen) {
    $rij = [ordered]@{ Naam = $naam }
    foreach ($server in $Servers) {
        try {
            $antwoord = Resolve-DnsName -Name $naam -Server $server -Type $Type -DnsOnly -ErrorAction Stop |
                Where-Object { $_.Type -eq $Type } |
                ForEach-Object { $_.IPAddress }
            $rij[$server] = ($antwoord | Sort-Object) -join ","
        } catch {
            $rij[$server] = "FOUT"
        }
    }
    $waarden = $Servers | ForEach-Object { $rij[$_] } | Select-Object -Unique
    $rij["Gelijk"] = ($waarden.Count -eq 1)
    [pscustomobject]$rij
}

$resultaten | Format-Table -AutoSize
```

## Gebruik

```powershell
.\Compare-Dns.ps1 -Namen "app.example.nl" -Servers "10.0.0.10","10.0.0.11"
```

## Toelichting

- `-DnsOnly` voorkomt dat Windows LLMNR of NetBIOS gebruikt.
- Een externe resolver (zoals 9.9.9.9) erbij geeft het verschil tussen het interne en het externe antwoord: verwacht bij split-DNS.
- `FOUT` betekent geen antwoord of NXDOMAIN; controleer de server en de naam.

## Controle achteraf

- De kolom `Gelijk` is `True` voor alle namen die op alle servers hetzelfde horen te zijn.
