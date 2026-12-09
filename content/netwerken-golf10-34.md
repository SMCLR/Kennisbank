---
id: sjabloon-vlan-en-ip-plan
title: Sjabloon: VLAN- en IP-adresplan voor een locatie
category: netwerken
subcategory: Documentatie
description: Een invulbaar sjabloon voor een VLAN- en IP-plan met nummering, subnetten, gateways, DHCP-bereiken en doel per VLAN, plus afspraken om het plan consistent te houden over meerdere locaties.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, VLAN, IPv4, Documentatie]
tags: [vlan-plan, ip-plan, sjabloon, documentatie, subnetten, dhcp-bereik, gateway, nummering, ipam]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IETF RFC 1918 | https://datatracker.ietf.org/doc/html/rfc1918 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Eén overzicht waarin per locatie staat welke VLAN's en adressen er zijn, zodat iedereen dezelfde afspraken volgt.

## Nummeringsafspraak (voorbeeld)

- Locatiecode in het tweede octet: hoofdkantoor = 10.**10**.x.x, vestiging Utrecht = 10.**20**.x.x.
- VLAN-nummer in het derde octet waar mogelijk: VLAN 20 → 10.10.**20**.0/24.
- Gateway altijd het eerste bruikbare adres (`.1`).
- Vaste adressen in `.2`–`.49`, DHCP vanaf `.50`.

## Sjabloon

```text
Locatie:            Hoofdkantoor (code 10)
Adresblok:          10.10.0.0/16
Laatst bijgewerkt:  [datum] door [naam]

| VLAN | Naam        | Subnet          | Gateway     | DHCP-bereik        | Doel / opmerking              |
|------|-------------|-----------------|-------------|--------------------|-------------------------------|
| 10   | BEHEER      | 10.10.10.0/24   | 10.10.10.1  | geen               | Switches, AP's, UPS, iLO      |
| 20   | KANTOOR     | 10.10.20.0/23   | 10.10.20.1  | .20.50 - .21.250   | Werkplekken                   |
| 30   | PRINTERS    | 10.10.30.0/24   | 10.10.30.1  | reserveringen      | Printers en MFP's             |
| 40   | VOIP        | 10.10.40.0/24   | 10.10.40.1  | .40.50 - .40.250   | IP-telefoons, optie 66        |
| 50   | SERVERS     | 10.10.50.0/24   | 10.10.50.1  | geen               | Alleen vaste adressen         |
| 60   | IOT         | 10.10.60.0/24   | 10.10.60.1  | .60.50 - .60.250   | Camera's, sensoren, geïsoleerd|
| 90   | GASTEN      | 10.10.90.0/23   | 10.10.90.1  | .90.20 - .91.250   | Alleen internet, korte lease  |
| 999  | NATIVE-LEEG | geen            | geen        | geen               | Native VLAN op trunks, ongebruikt |
```

## Afspraken

- Nieuw VLAN of subnet alleen via een change en eerst in dit plan.
- VLAN-namen gelijk op alle switches en in de firewall.
- Native VLAN op trunks is een ongebruikt VLAN.
- Gebruik geen 192.168.0.0/24 of 192.168.1.0/24 (botst met thuisnetwerken bij VPN).

## Controle achteraf

- Vergelijk het plan met de werkelijke configuratie (`show vlan brief`, DHCP-scopes, firewallinterfaces) en los verschillen op.
---
id: sjabloon-firewallregel-aanvraag
title: Sjabloon: aanvraag voor een nieuwe firewallregel
category: netwerken
subcategory: Firewall
description: Een invulbaar aanvraagformulier voor firewallwijzigingen met bron, bestemming, poorten, reden, eigenaar, looptijd en beoordeling, zodat elke regel te herleiden en later op te ruimen is.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Firewall, Change management]
tags: [firewallaanvraag, sjabloon, change, eigenaar, looptijd, least-privilege, beoordeling, documentatie, toegangsregel]
wp: [B1-K2-W2, B1-K3-W2, P2-K2-W2]
status: general
source: ITIL | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Firewallwijzigingen gestructureerd aanvragen en beoordelen, zodat de regelset niet onbeheersbaar groeit.

## Sjabloon

```text
AANVRAAG FIREWALLREGEL

Aanvrager:                    Afdeling:
Datum aanvraag:               Gewenste datum:
Ticket/change-nummer:

1. WAT MOET ER MOGELIJK WORDEN?
   Korte omschrijving in gewone taal:

2. TECHNISCHE GEGEVENS
   | Bron (naam/IP/netwerk) | Bestemming (naam/IP) | Protocol | Poort(en) | Richting |
   |------------------------|----------------------|----------|-----------|----------|
   |                        |                      | TCP/UDP  |           |          |

3. REDEN EN BELANG
   Welke toepassing/dienst heeft dit nodig?
   Wat gebeurt er als de regel er niet komt?

4. EIGENAAR EN LOOPTIJD
   Eigenaar van de regel (persoon/rol):
   Permanent of tijdelijk? Indien tijdelijk, einddatum:

5. BEOORDELING (door netwerkbeheer/security)
   [ ] Bron en bestemming zo specifiek mogelijk (geen "any")
   [ ] Alleen de benodigde poorten
   [ ] Versleuteld protocol waar mogelijk
   [ ] Past binnen het segmentatiebeleid
   [ ] Logging aan
   Besluit: goedgekeurd / afgewezen / aangepast
   Beoordeeld door:                 Datum:

6. UITVOERING
   Regelnaam in de firewall:
   Uitgevoerd door:                 Datum:
   Getest door aanvrager:           Datum:
```

## Tips

- Vraag om poorten van de leverancier van de toepassing, niet "alles open voor de zekerheid".
- Tijdelijke regels krijgen een einddatum in de regelnaam of het commentaar.

## Controle achteraf

- Elke regel in de firewall verwijst naar een aanvraag met eigenaar.
---
id: sjabloon-netwerkchange-aanvraag
title: Sjabloon: change-aanvraag voor een netwerkwijziging
category: netwerken
subcategory: Change en incident
description: Een invulbaar sjabloon voor een change-aanvraag met beschrijving, impact- en risicoanalyse, uitvoeringsstappen, testplan, terugvalplan en communicatie.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Change management, Documentatie]
tags: [change, rfc, sjabloon, risicoanalyse, terugvalplan, testplan, impact, cab, communicatie]
wp: [B1-K2-W2, B1-K3-W2, P2-K2-W2]
status: general
source: ITIL | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een netwerkwijziging zo voorbereiden dat een ander kan beoordelen of het verantwoord is, en die het zo nodig ook zelf kan uitvoeren.

## Sjabloon

```text
CHANGE-AANVRAAG

Nummer:                Aanvrager:              Uitvoerder:
Type: standaard / normaal / spoed
Gepland: [datum] van [tijd] tot [tijd]

1. BESCHRIJVING
   Wat gaat er veranderen?
   Waarom is de wijziging nodig?

2. BETROKKEN ONDERDELEN
   Apparaten / diensten / locaties:

3. IMPACT
   Merken gebruikers iets? Zo ja, wie, wat en hoe lang?
   Onderbreking verwacht: ja / nee, duur:

4. RISICO
   | Risico                         | Kans  | Gevolg | Maatregel            |
   |--------------------------------|-------|--------|----------------------|
   |                                |       |        |                      |

5. UITVOERINGSSTAPPEN
   1.
   2.
   3.
   (inclusief exacte commando's of verwijzing naar het draaiboek)

6. TESTPLAN
   | Test                              | Verwacht resultaat | Resultaat |
   |-----------------------------------|--------------------|-----------|
   |                                   |                    |           |

7. TERUGVALPLAN
   Wanneer vallen we terug (criteria/uiterste tijdstip)?
   Stappen om terug te gaan:
   Verwachte duur terugval:

8. COMMUNICATIE
   Wie wordt vooraf geïnformeerd, hoe en wanneer?
   Wie na afloop?

9. GOEDKEURING
   Goedgekeurd door:                 Datum:

10. EVALUATIE (na uitvoering)
   Geslaagd / deels / teruggedraaid
   Bijzonderheden:
```

## Controle achteraf

- Een collega kan met alleen dit document de wijziging uitvoeren en terugdraaien.
---
id: sjabloon-overdrachtsdocument-netwerk
title: Sjabloon: overdrachtsdocument voor een netwerk aan beheer of een nieuwe beheerder
category: netwerken
subcategory: Documentatie
description: Een sjabloon om een netwerk over te dragen aan een beheerorganisatie of collega, met overzicht, toegang, kritieke onderdelen, contracten, bekende problemen en geplande werkzaamheden.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Documentatie, Beheer]
tags: [overdracht, overdrachtsdocument, sjabloon, documentatie, beheer, contracten, leveranciers, bekende-problemen, toegang]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: ITIL | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ervoor zorgen dat een netwerk na een project of bij het vertrek van een beheerder zonder kennisverlies verder kan worden beheerd.

## Sjabloon

```text
OVERDRACHTSDOCUMENT NETWERK

Organisatie / locatie:
Overdragende partij:            Ontvangende partij:
Datum:

1. OVERZICHT
   Korte beschrijving van het netwerk, aantal locaties, gebruikers, apparaten.
   Verwijzing naar netwerktekening (fysiek en logisch):
   Verwijzing naar VLAN- en IP-plan:

2. APPARATUUR
   | Apparaat | Type/model | Locatie | Beheeradres | Firmware | Garantie tot |
   |----------|------------|---------|-------------|----------|--------------|

3. TOEGANG
   Waar staan de inloggegevens? (wachtwoordkluis, niet in dit document)
   Out-of-band-toegang / console:
   Wie heeft beheerrechten?

4. EXTERNE VERBINDINGEN EN CONTRACTEN
   | Dienst | Leverancier | Contractnummer | Storingsnummer | SLA | Einddatum |
   |--------|-------------|----------------|----------------|-----|-----------|

5. KRITIEKE ONDERDELEN EN AFHANKELIJKHEDEN
   Wat legt bij uitval veel plat? Wat is redundant, wat niet?

6. MONITORING EN BACK-UP
   Monitoringsysteem en wie meldingen ontvangt:
   Configuratieback-ups: waar, hoe vaak, getest op:

7. BEKENDE PROBLEMEN EN WORKAROUNDS

8. GEPLANDE EN OPENSTAANDE WERKZAAMHEDEN

9. CONTACTPERSONEN

10. AFTEKENEN
    Overgedragen door:              Ontvangen door:
    Openstaande vragen:
```

## Controle achteraf

- De ontvangende partij heeft met dit document zelfstandig ingelogd op een apparaat, een back-up teruggevonden en de storingslijn van de provider kunnen vinden.
---
id: bash-dns-check-script
title: Bash-script: belangrijke DNS-records van een domein controleren
category: netwerken
subcategory: DNS
description: Een bash-script dat met dig de A-, AAAA-, MX-, NS-, TXT- en CAA-records van een domein opvraagt, de SPF- en DMARC-records toont en controleert of alle nameservers hetzelfde serienummer hebben.
kind: script
platform: Linux
difficulty: gemiddeld
tech: [Netwerken, DNS, Bash]
tags: [dig, dns-check, bash, mx, spf, dmarc, soa-serial, nameservers, script]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: ISC BIND dig | https://bind9.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een snelle gezondheidscontrole van de DNS van een domein, bijvoorbeeld na een verhuizing naar een andere DNS-provider.

## Script

`dnscheck.sh`:

```bash
#!/usr/bin/env bash
domein="${1:?Gebruik: ./dnscheck.sh example.nl}"

echo "== Basisrecords voor $domein =="
for type in A AAAA MX NS CAA; do
  printf "%-5s " "$type"
  dig +short "$domein" "$type" | paste -sd ' ' -
done

echo
echo "== SPF =="
dig +short "$domein" TXT | grep -i "v=spf1" || echo "geen SPF-record"

echo
echo "== DMARC =="
dig +short "_dmarc.$domein" TXT || true

echo
echo "== SOA-serienummer per nameserver =="
for ns in $(dig +short "$domein" NS); do
  serial=$(dig +short @"$ns" "$domein" SOA | awk '{print $3}')
  echo "$ns  ${serial:-geen antwoord}"
done
```

```bash
chmod +x dnscheck.sh
./dnscheck.sh example.nl
```

## Uitvoer beoordelen

- **Geen MX:** het domein ontvangt geen mail (of gebruikt het A-record als terugval).
- **Meerdere SPF-records:** fout; er mag er maar één zijn.
- **Geen DMARC:** e-mailvervalsing wordt niet tegengegaan.
- **Verschillende serienummers:** nameservers zijn niet gesynchroniseerd; controleer zoneoverdracht of de provider.

## Controle achteraf

- Alle nameservers geven hetzelfde serienummer, en de records komen overeen met de documentatie.
---
id: powershell-netwerkadapter-inventaris
title: PowerShell-script: inventaris van netwerkadapters en IP-instellingen maken
category: netwerken
subcategory: Windows netwerkbeheer
description: Een PowerShell-script dat per netwerkadapter de naam, status, snelheid, MAC-adres, IP-adressen, gateway, DNS-servers en DHCP-status verzamelt en als CSV opslaat, lokaal of op meerdere computers.
kind: script
platform: Windows
difficulty: gemiddeld
tech: [Netwerken, PowerShell, Windows]
tags: [powershell, get-netadapter, get-netipconfiguration, inventaris, csv, dhcp, dns-servers, mac-adres, script]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/powershell/module/netadapter/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel een overzicht van de netwerkinstellingen van een of meer Windows-computers, bijvoorbeeld voor documentatie of bij een migratie.

## Script

`Get-NetInventaris.ps1`:

```powershell
param(
    [string[]]$Computers = @($env:COMPUTERNAME),
    [string]$Pad = ".\netwerk-inventaris.csv"
)

$blok = {
    Get-NetAdapter | ForEach-Object {
        $adapter = $_
        $config = Get-NetIPConfiguration -InterfaceIndex $adapter.ifIndex -ErrorAction SilentlyContinue
        $ipif = Get-NetIPInterface -InterfaceIndex $adapter.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue
        [pscustomobject]@{
            Computer   = $env:COMPUTERNAME
            Adapter    = $adapter.Name
            Status     = $adapter.Status
            Snelheid   = $adapter.LinkSpeed
            MAC        = $adapter.MacAddress
            IPv4       = ($config.IPv4Address.IPAddress -join ";")
            IPv6       = ($config.IPv6Address.IPAddress -join ";")
            Gateway    = ($config.IPv4DefaultGateway.NextHop -join ";")
            DNS        = ($config.DNSServer | Where-Object AddressFamily -eq 2 | ForEach-Object { $_.ServerAddresses }) -join ";"
            DHCP       = $ipif.Dhcp
        }
    }
}

$resultaat = foreach ($pc in $Computers) {
    if ($pc -eq $env:COMPUTERNAME) { & $blok }
    else { Invoke-Command -ComputerName $pc -ScriptBlock $blok }
}

$resultaat | Select-Object Computer, Adapter, Status, Snelheid, MAC, IPv4, IPv6, Gateway, DNS, DHCP |
    Export-Csv -Path $Pad -NoTypeInformation -Encoding UTF8
$resultaat | Format-Table Computer, Adapter, Status, IPv4, Gateway, DHCP -AutoSize
```

## Gebruik

```powershell
.\Get-NetInventaris.ps1
.\Get-NetInventaris.ps1 -Computers "srv01","srv02" -Pad C:\Temp\servers.csv
```

Voor externe computers moet PowerShell Remoting (WinRM) aanstaan en heb je beheerrechten nodig.

## Controle achteraf

- Open de CSV in Excel en controleer dat servers geen DHCP gebruiken en de verwachte DNS-servers hebben.
