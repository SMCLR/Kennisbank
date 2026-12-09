---
id: dhcp-optie-43-60-access-points-voip
title: DHCP-optie 43 en 60: access points en IP-telefoons hun controller of server laten vinden
category: netwerken
subcategory: DHCP
description: Legt uit hoe DHCP-optie 60 (vendor class) en optie 43 (vendorspecifieke informatie) worden gebruikt om access points hun controller te laten vinden, hoe je de hexwaarde opbouwt en welke opties IP-telefoons gebruiken.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, DHCP, Wi-Fi, VoIP]
tags: [dhcp-optie-43, dhcp-optie-60, vendor-class, wlc, access-point, controller-discovery, optie-66, optie-150, voip]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: IETF RFC 2132 | https://datatracker.ietf.org/doc/html/rfc2132 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Nieuwe access points of IP-telefoons zonder handmatige configuratie laten aanmelden bij hun controller of provisioning-server.

## Optie 60 en 43

- **Optie 60 (Vendor Class Identifier):** het apparaat vertelt in zijn DHCP-verzoek wat voor apparaat het is, bijvoorbeeld een tekst met de fabrikant en het model.
- **Optie 43 (Vendor Specific Information):** de DHCP-server geeft informatie terug die alleen dat soort apparaat begrijpt, zoals het IP-adres van de controller.

De server moet dus op basis van optie 60 de juiste optie 43 meegeven (op Windows met een vendor class, op andere servers met een klasse of policy).

## Voorbeeld: controlleradres in hex

Veel controllers verwachten optie 43 als TLV: type `f1`, lengte (4 bytes per adres), daarna de adressen in hex.

```text
Controller 10.10.10.5
type f1, lengte 04, adres 0a 0a 0a 05
optie 43 = f1040a0a0a05
```

Met twee controllers (10.10.10.5 en 10.10.10.6) wordt de lengte `08`:

```text
f1080a0a0a050a0a0a06
```

Het exacte formaat verschilt per fabrikant. Controleer het in de documentatie van je access points.

## IP-telefoons

| Optie | Gebruik |
| --- | --- |
| 66 | Naam of adres van de TFTP- of provisioning-server |
| 150 | Lijst met TFTP-servers (vooral Cisco-telefoons) |
| 42 | NTP-server |

## Controle achteraf

- Leg een DHCP-uitwisseling vast met Wireshark (filter `dhcp`) en controleer dat optie 43 in de Offer staat.
- Controleer op de controller dat het nieuwe access point zich aanmeldt.
---
id: dhcp-optie-66-67-pxe-boot
title: Opstarten via het netwerk (PXE) met DHCP-optie 66 en 67, voor BIOS en UEFI
category: netwerken
subcategory: DHCP
description: Legt uit hoe een computer via PXE een opstartbestand vindt, welke rol DHCP-optie 66 en 67 en IP-helpers spelen en hoe je verschillende opstartbestanden voor BIOS en UEFI aanbiedt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, DHCP, PXE, TFTP]
tags: [pxe, netwerkboot, dhcp-optie-66, dhcp-optie-67, tftp, uefi, bios, optie-93, wds]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: IETF RFC 4578 | https://datatracker.ietf.org/doc/html/rfc4578 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Computers automatisch installeren via het netwerk, bijvoorbeeld met WDS, MECM of een Linux-installatieserver.

## Hoe PXE werkt

1. De netwerkkaart vraagt via DHCP een adres aan en geeft aan dat hij een PXE-client is.
2. De client krijgt het adres van de opstartserver (`next-server` of optie 66) en de bestandsnaam (optie 67).
3. De client haalt dat bestand op met TFTP en start het.

## BIOS en UEFI

Oude BIOS-machines en UEFI-machines hebben verschillende opstartbestanden nodig. De client geeft zijn architectuur door in **optie 93**:

| Optie 93 | Architectuur |
| --- | --- |
| 0 | BIOS (x86) |
| 7 of 9 | UEFI x64 |

Maak op de DHCP-server een policy of klasse per architectuur met een eigen optie 67. Met alleen één vaste optie 67 werkt opstarten maar voor één soort machine.

## Opties of IP-helper

Bij Microsoft WDS en MECM is het advies vaak om **geen** optie 66 en 67 te gebruiken, maar een IP-helper (DHCP-relay) naar de PXE-server toe te voegen. De PXE-server antwoordt dan zelf met het juiste bestand per architectuur.

```text
interface Vlan20
 ip helper-address 10.0.0.10   ! DHCP-server
 ip helper-address 10.0.0.20   ! PXE-server
```

## Veelvoorkomende fouten

- "PXE-E53: No boot filename received": optie 67 ontbreekt, of de PXE-server antwoordt niet.
- Time-outs bij TFTP: een firewall blokkeert UDP 69 of de dynamische poorten die TFTP daarna gebruikt.

## Controle achteraf

- Start een testmachine in BIOS- en in UEFI-modus en controleer dat beide het juiste menu krijgen.
---
id: dhcp-leasetijd-kiezen
title: De juiste DHCP-leasetijd kiezen voor kantoor, gastnetwerk en servers
category: netwerken
subcategory: DHCP
description: Legt uit wat de leasetijd doet, hoe vernieuwen werkt (T1 en T2) en welke leasetijd past bij een kantoornetwerk, een druk gastnetwerk of een netwerk met vaste apparaten.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, DHCP, IPv4]
tags: [leasetijd, dhcp-lease, t1, t2, renew, rebind, gastnetwerk, pool-uitputting, dhcp]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IETF RFC 2131 | https://datatracker.ietf.org/doc/html/rfc2131 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een leasetijd kiezen die past bij hoe snel apparaten komen en gaan, zodat de pool niet vol raakt en de DHCP-server niet onnodig druk is.

## Hoe vernieuwen werkt

- Na **50 %** van de leasetijd (T1) vraagt de client zijn eigen DHCP-server om verlenging.
- Lukt dat niet, dan probeert hij na **87,5 %** (T2) elke DHCP-server.
- Is de lease verlopen zonder verlenging, dan stopt de client met het adres.

## Richtwaarden

| Netwerk | Leasetijd | Reden |
| --- | --- | --- |
| Gastnetwerk, hotel, evenement | 1 tot 4 uur | Veel wisselende apparaten, pool raakt anders vol |
| Kantoor met laptops | 8 uur tot 1 dag | Apparaten komen dagelijks terug |
| Vaste werkplekken, printers | 3 tot 8 dagen | Weinig wisseling, minder verkeer |

Windows DHCP gebruikt standaard 8 dagen. Dat is voor een druk wifi-netwerk vaak te lang.

## Overwegingen

- **Korte lease:** pool blijft vrij, maar meer DHCP-verkeer en meer kans op problemen als de server even weg is.
- **Lange lease:** stabiel, maar een vol netwerk kan nieuwe apparaten pas toelaten als oude leases verlopen.
- Bij een geplande wijziging van gateway of DNS: verlaag de leasetijd een paar dagen vooraf, zodat clients de nieuwe instellingen snel krijgen.

## Controle achteraf

- Volg het percentage gebruikte adressen per scope. Blijft het boven 80 %, verkort de leasetijd of vergroot de pool.
---
id: dhcpv6-versus-slaac-rdnss-clientondersteuning
title: DHCPv6 of SLAAC met RDNSS: welke methode werkt op welke apparaten
category: netwerken
subcategory: IPv6
description: Legt de M- en O-vlaggen in Router Advertisements uit, het verschil tussen stateful DHCPv6, stateless DHCPv6 en SLAAC met RDNSS, en waarom Android geen stateful DHCPv6 ondersteunt.
kind: concept
platform: Windows, Linux, Android, iOS, macOS
difficulty: gevorderd
tech: [Netwerken, IPv6, DHCPv6, SLAAC]
tags: [dhcpv6, slaac, rdnss, router-advertisement, m-vlag, o-vlag, android, stateful, stateless]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IETF RFC 8106 | https://datatracker.ietf.org/doc/html/rfc8106 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een IPv6-adresmethode kiezen die op alle apparaten in het netwerk werkt.

## De vlaggen in de Router Advertisement

| M (Managed) | O (Other) | Betekenis |
| --- | --- | --- |
| 0 | 0 | Alleen SLAAC; DNS via RDNSS in de RA |
| 0 | 1 | SLAAC voor het adres, stateless DHCPv6 voor DNS en andere opties |
| 1 | 0 of 1 | Stateful DHCPv6: de server deelt adressen uit |

**RDNSS** (RFC 8106) zet het adres van de DNS-server rechtstreeks in de Router Advertisement.

## Ondersteuning

| Systeem | SLAAC + RDNSS | Stateful DHCPv6 |
| --- | --- | --- |
| Windows 10/11 | Ja | Ja |
| macOS, iOS | Ja | Ja |
| Linux | Ja | Ja |
| Android | Ja | **Nee** |

Een netwerk met alleen stateful DHCPv6 (M=1 en geen bruikbaar prefix voor SLAAC) geeft Android-apparaten dus geen IPv6-adres.

## Advies

- Gebruik **SLAAC met RDNSS en tegelijk stateless DHCPv6** (O=1) voor DNS: dan werkt het voor iedereen.
- Wil je voor beheerde servers vaste adressen, geef die dan statisch of via stateful DHCPv6 in een eigen serversegment.

## Controle achteraf

```bash
rdisc6 eth0
```

- Controleer in de uitvoer de vlaggen en of een RDNSS-optie aanwezig is.
- Test met een Android-apparaat dat het een IPv6-adres en DNS-server krijgt.
---
id: dhcp-optie-82-relay-agent-information
title: DHCP-optie 82 (relay agent information): toepassing en de bekende fout met DHCP-snooping
category: netwerken
subcategory: DHCP-beveiliging
description: Legt uit hoe een switch of relay met optie 82 de poort en het apparaat toevoegt aan een DHCP-verzoek, waarvoor dat gebruikt wordt en waarom clients geen adres krijgen als snooping optie 82 toevoegt zonder relay-adres.
kind: concept
platform: Cisco IOS en andere switches
difficulty: gevorderd
tech: [Netwerken, DHCP, Switching, Cisco]
tags: [optie-82, relay-agent-information, circuit-id, remote-id, dhcp-snooping, giaddr, trust-all, cisco, dhcp-relay]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: IETF RFC 3046 | https://datatracker.ietf.org/doc/html/rfc3046 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wat optie 82 doet, en een veelvoorkomende storing oplossen waarbij clients na het inschakelen van DHCP-snooping geen adres meer krijgen.

## Wat optie 82 doet

Een switch of relay voegt aan het DHCP-verzoek informatie toe over waar de client zit:

- **Circuit ID:** de poort en het VLAN.
- **Remote ID:** de identiteit van de switch (vaak het MAC-adres).

De DHCP-server kan daarmee per poort of locatie een adres kiezen, of leases loggen met de exacte aansluiting.

## De bekende fout

Een Cisco-switch met DHCP-snooping voegt standaard optie 82 toe, maar is zelf geen relay. Het relay-adres (`giaddr`) blijft daardoor `0.0.0.0`. Een verderop liggende relay of DHCP-server ziet een pakket met optie 82 maar zonder geldig relay-adres en gooit het weg.

## Oplossingen (kies één)

Optie 82 niet laten toevoegen op de access-switch:

```text
no ip dhcp snooping information option
```

Of de router of L3-switch die het pakket ontvangt laten vertrouwen:

```text
ip dhcp relay information trust-all
```

Kies bewust: als je optie 82 nergens gebruikt, is het uitzetten op de access-switch het eenvoudigst.

## Controle achteraf

- Controleer met `show ip dhcp snooping binding` dat clients weer leases krijgen.
- Leg op de server of relay een DHCP-pakket vast en kijk of optie 82 wel of niet aanwezig is.
---
id: kea-dhcpv4-subnet-reservering-configureren
title: Kea DHCPv4 configureren: subnet, pool, opties en een reservering
category: netwerken
subcategory: DHCP
description: Laat een complete, minimale configuratie zien voor de Kea DHCPv4-server met een subnet, pool, gateway en DNS-opties en een reservering, en hoe je de configuratie test en leases controleert.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, DHCP, Linux, Kea]
tags: [kea, dhcpv4, kea-dhcp4, subnet4, pool, reservering, option-data, memfile, isc]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: ISC Kea-documentatie | https://kea.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Linux-server inrichten als DHCP-server met Kea, de opvolger van ISC DHCP.

## Configuratie

`/etc/kea/kea-dhcp4.conf`:

```json
{
  "Dhcp4": {
    "interfaces-config": { "interfaces": [ "eth0" ] },
    "lease-database": {
      "type": "memfile",
      "persist": true,
      "name": "/var/lib/kea/kea-leases4.csv"
    },
    "valid-lifetime": 28800,
    "subnet4": [
      {
        "id": 1,
        "subnet": "192.0.2.0/24",
        "pools": [ { "pool": "192.0.2.100 - 192.0.2.200" } ],
        "option-data": [
          { "name": "routers", "data": "192.0.2.1" },
          { "name": "domain-name-servers", "data": "192.0.2.53" },
          { "name": "domain-name", "data": "example.local" }
        ],
        "reservations": [
          { "hw-address": "00:1a:2b:3c:4d:5e", "ip-address": "192.0.2.50", "hostname": "printer-balie" }
        ]
      }
    ]
  }
}
```

- `valid-lifetime` is de leasetijd in seconden (hier 8 uur).
- Recente Kea-versies verwachten een `id` per subnet.
- De reservering valt bewust buiten de pool.

## Testen en starten

```bash
sudo kea-dhcp4 -t /etc/kea/kea-dhcp4.conf
sudo systemctl restart kea-dhcp4-server
sudo journalctl -u kea-dhcp4-server -n 30
```

De servicenaam verschilt per distributie (bijvoorbeeld `kea-dhcp4-server` of `isc-kea-dhcp4-server`).

## Leases bekijken

```bash
sudo tail -n 5 /var/lib/kea/kea-leases4.csv
```

## Controle achteraf

- Laat een testclient een adres aanvragen en controleer gateway en DNS.
- Controleer dat het apparaat met de reservering altijd 192.0.2.50 krijgt.
