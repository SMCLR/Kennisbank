---
id: oefen-auto-ps-html-rapport
title: Oefenopdracht: Een HTML-statusrapport genereren met ConvertTo-Html
category: oefenopdrachten
subcategory: automatisering
description: Je zet systeemgegevens met PowerShell om naar een leesbare HTML-pagina met eigen opmaak.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [PowerShell, HTML]
tags: [oefenopdracht, oefening, powershell, convertto-html, rapportage, services, automatisering]
labs: [Windows 10 of 11 client, PowerShell 5.1 of nieuwer]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt van ruwe PowerShell-uitvoer een rapport dat een collega zonder PowerShell kan openen in een browser. Je leert objecten selecteren, omzetten naar HTML en opmaken met een stijlblok.

## De opdracht

1. Haal de services op die nu draaien en selecteer de eigenschappen Name, DisplayName en Status.
2. Zet het resultaat om met ConvertTo-Html. Geef de pagina een titel en voeg met -PreContent een kop toe met de computernaam en de datum.
3. Voeg met -Head een korte stijl toe: een lettertype, een rand om de tabel en een grijze achtergrond voor de kopcellen.
4. Sla het resultaat op in een bestand in je documentenmap en open het in de browser.
5. Breid het rapport uit met een tweede tabel, bijvoorbeeld de vrije schijfruimte, en let op de volgorde van de onderdelen.

## Beoordelingscriteria

- Het bestand opent zonder fouten in een browser.
- De tabel toont alleen de gevraagde kolommen.
- De opmaak komt uit het stijlblok en niet uit losse HTML-tags.
- Datum en computernaam staan boven de tabel.

## Verwachte uitkomst

Een HTML-bestand met een opgemaakte tabel van draaiende services en een kop met computernaam en datum.

```powershell safe
$stijl = '<style>body{font-family:Segoe UI} table{border-collapse:collapse} th,td{border:1px solid #999;padding:4px} th{background:#ddd}</style>'
Get-Service | Where-Object Status -eq 'Running' |
    Select-Object Name, DisplayName, Status |
    ConvertTo-Html -Title 'Statusrapport' -Head $stijl -PreContent "<h1>$env:COMPUTERNAME - $(Get-Date -Format 'yyyy-MM-dd')</h1>" |
    Out-File "$HOME\Documents\rapport.html" -Encoding utf8
Invoke-Item "$HOME\Documents\rapport.html"
```

## Controle achteraf

- Open het bestand in een teksteditor en controleer of het stijlblok in de head staat.
- Vergelijk het aantal tabelrijen met de uitvoer van Get-Service | Where-Object Status -eq 'Running' | Measure-Object.
- Noteer wat er gebeurt als je Out-File zonder -Encoding gebruikt en speciale tekens in de data staan.
---
id: oefen-auto-bash-tekstfilters
title: Oefenopdracht: Gebruikersgegevens verwerken met cut, sort en uniq
category: oefenopdrachten
subcategory: automatisering
description: Je haalt uit /etc/passwd een overzicht van gebruikte shells met aantallen.
kind: template
platform: Linux
difficulty: beginner
tech: [Bash, cut, sort, uniq]
tags: [oefenopdracht, oefening, bash, cut, sort, uniq, passwd, tekstverwerking]
labs: [Linux VM met Bash, Terminalvenster]
wp: [B1-K1-W2]
status: general
source: GNU Coreutils | https://www.gnu.org/software/coreutils/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert met kleine filters een tekstbestand omzetten in een overzicht. Het bestand /etc/passwd is hiervoor geschikt: elke regel heeft zeven velden gescheiden door een dubbele punt.

## De opdracht

1. Bekijk een paar regels van /etc/passwd met head en leg uit wat het zevende veld bevat.
2. Haal met cut alleen het zevende veld op. Gebruik de dubbele punt als scheidingsteken.
3. Sorteer het resultaat met sort, zodat gelijke waarden onder elkaar staan.
4. Tel de gelijke regels met uniq -c.
5. Sorteer het eindresultaat op aantal, van hoog naar laag.
6. Maak een tweede overzicht met alleen de gebruikersnamen (veld 1) van accounts met de shell /bin/bash.

## Beoordelingscriteria

- Het overzicht toont per shell een aantal.
- uniq staat direct na een sort; je kunt uitleggen waarom.
- Het tweede overzicht bevat alleen accounts met /bin/bash.

## Verwachte uitkomst

Een lijst met shells en aantallen, bijvoorbeeld met /usr/sbin/nologin bovenaan, plus een lijst gebruikersnamen met een bash-shell. Er wordt niets gewijzigd.

```bash safe
cut -d: -f7 /etc/passwd | sort | uniq -c | sort -rn
awk -F: '$7 == "/bin/bash" {print $1}' /etc/passwd
```

## Controle achteraf

- Tel de regels van /etc/passwd met wc -l en vergelijk de som van de aantallen met dat getal.
- Haal sort weg uit de eerste pijplijn en noteer waarom het resultaat dan niet klopt.
- Controleer dat het bestand ongewijzigd is: de commando's lezen alleen.
---
id: oefen-auto-bash-sed-config
title: Oefenopdracht: Configuratiewaarden aanpassen met sed na het maken van een kopie
category: oefenopdrachten
subcategory: automatisering
description: Je wijzigt een instelling in een configuratiebestand met sed -i en controleert het resultaat met diff.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Bash, sed, diff]
tags: [oefenopdracht, oefening, bash, sed, diff, configuratie, back-up]
labs: [Linux VM met Bash, Terminalvenster]
wp: [B1-K1-W2]
status: general
source: GNU sed | https://www.gnu.org/software/sed/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je past een instelling automatisch aan zonder een editor te openen en je leert dat je vooraf een kopie maakt. Je werkt op een oefenbestand, niet op een echt configuratiebestand van het systeem.

## De opdracht

1. Maak een oefenbestand app.conf met drie regels: poort, loglevel en omgeving.
2. Maak een kopie met de extensie .bak.
3. Wijzig met sed -i de poort van 8080 naar 9090. Anker het patroon met ^ zodat alleen de bedoelde regel verandert.
4. Wijzig het loglevel van info naar debug in dezelfde opdracht met een tweede expressie.
5. Vergelijk het origineel en de kopie met diff -u en noteer de verschillen.
6. Herstel het bestand vanaf de kopie.

## Beoordelingscriteria

- De .bak-kopie bestaat vóór de wijziging.
- Alleen de twee bedoelde regels zijn gewijzigd.
- De diff-uitvoer staat in het verslag.

## Verwachte uitkomst

Een bestand app.conf met poort 9090 en loglevel debug, een ongewijzigd app.conf.bak en een diff die precies twee regels toont.

```bash change
printf 'poort=8080\nloglevel=info\nomgeving=test\n' > app.conf
cp app.conf app.conf.bak
sed -i -e 's/^poort=8080$/poort=9090/' -e 's/^loglevel=info$/loglevel=debug/' app.conf
diff -u app.conf.bak app.conf
```

## Controle achteraf

- Controleer met cat dat de regel omgeving=test niet is aangepast.
- Herstel met cp app.conf.bak app.conf en controleer dat diff geen verschil meer toont.
- Beschrijf waarom je sed -i nooit zonder kopie op een productiebestand uitvoert.
---
id: oefen-auto-python-hosts-pingen
title: Oefenopdracht: Bereikbaarheid van hosts uit een tekstbestand testen met Python
category: oefenopdrachten
subcategory: automatisering
description: Je schrijft een Python-script dat een hostlijst inleest en per host bereikbaar of onbereikbaar meldt.
kind: template
platform: Windows en Linux
difficulty: gemiddeld
tech: [Python, subprocess, ping]
tags: [oefenopdracht, oefening, python, ping, subprocess, bereikbaarheid, monitoring]
labs: [Computer met Python 3, Tekstbestand hosts.txt, Netwerkverbinding]
wp: [B1-K1-W2]
status: general
source: Python Software Foundation | https://www.python.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leest een lijst met hostnamen of IP-adressen uit een bestand en test van elke host of hij antwoordt op ping. Je oefent met bestanden lezen, een externe opdracht starten en de afsluitcode beoordelen.

## De opdracht

1. Maak hosts.txt met één host per regel, bijvoorbeeld localhost, het adres van je gateway en een adres dat niet bestaat.
2. Lees het bestand in en sla lege regels over.
3. Start per host één ping met subprocess.run. Op Linux gebruik je -c 1, op Windows -n 1.
4. Beoordeel de returncode: 0 betekent dat de host antwoordde.
5. Print per host de regel host: bereikbaar of host: onbereikbaar.
6. Zorg dat het script niet blijft hangen op een host die niet antwoordt, bijvoorbeeld met de parameter timeout van subprocess.run.

## Beoordelingscriteria

- Het script werkt op het besturingssysteem van je eigen computer.
- Een niet-bestaande host leidt niet tot een foutmelding van Python.
- De uitvoer is per host op één regel leesbaar.

## Verwachte uitkomst

Een script dat voor elke regel uit hosts.txt een bereikbaar- of onbereikbaar-melding toont.

```python
import platform, subprocess

optie = "-n" if platform.system() == "Windows" else "-c"
with open("hosts.txt") as bestand:
    for regel in bestand:
        host = regel.strip()
        if not host:
            continue
        try:
            r = subprocess.run(["ping", optie, "1", host], capture_output=True, timeout=10)
            print(host + (": bereikbaar" if r.returncode == 0 else ": onbereikbaar"))
        except subprocess.TimeoutExpired:
            print(host + ": onbereikbaar")
```

## Controle achteraf

- Controleer localhost: die moet bereikbaar zijn.
- Controleer het onbestaande adres: dat moet onbereikbaar zijn zonder traceback.
- Noteer dat een firewall ping kan blokkeren, waardoor onbereikbaar niet altijd betekent dat de host uit staat.
---
id: oefen-auto-ansible-playbook-pakket
title: Oefenopdracht: Een pakket installeren met een eenvoudig Ansible-playbook en idempotentie aantonen
category: oefenopdrachten
subcategory: automatisering
description: Je draait een playbook twee keer en verklaart het verschil tussen changed en ok.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Ansible, YAML]
tags: [oefenopdracht, oefening, ansible, playbook, idempotentie, pakketten, automatisering]
labs: [Linux VM met Ansible, Doelhost of dezelfde VM met sudo-rechten]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Ansible | https://www.ansible.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert dat een Ansible-playbook de gewenste toestand beschrijft en niet een reeks handelingen. Daardoor kun je het meerdere keren draaien met hetzelfde eindresultaat: dit heet idempotentie.

## De opdracht

1. Maak een inventorybestand inventory.ini met één host. Gebruik voor de lokale machine de regel localhost ansible_connection=local.
2. Schrijf een playbook installeer.yml met één taak die met de module ansible.builtin.package het pakket tree installeert (state: present) en become: true gebruikt.
3. Draai het playbook en noteer in de samenvatting de aantallen ok en changed.
4. Draai het playbook direct nog een keer en noteer de aantallen opnieuw.
5. Verklaar het verschil in een korte alinea.

## Beoordelingscriteria

- De eerste run toont changed=1 als het pakket nog niet aanwezig was.
- De tweede run toont changed=0.
- De verklaring noemt dat de taak controleert of de gewenste toestand al bestaat.

## Verwachte uitkomst

Twee runs van hetzelfde playbook, waarvan alleen de eerste iets wijzigt, en een verklaring van het verschil.

```yaml
- name: Pakket installeren
  hosts: all
  become: true
  tasks:
    - name: Zorg dat tree aanwezig is
      ansible.builtin.package:
        name: tree
        state: present
```

```bash change
ansible-playbook -i inventory.ini installeer.yml --ask-become-pass
```

## Controle achteraf

- Controleer met tree --version of het pakket is geïnstalleerd.
- Controleer in de samenvatting van de tweede run dat failed=0 en changed=0.
- Draai het playbook met de optie --check en noteer wat die run doet.
---
id: oefen-auto-git-mergeconflict
title: Oefenopdracht: Een mergeconflict in Git veroorzaken en oplossen
category: oefenopdrachten
subcategory: automatisering
description: Je werkt in twee branches aan hetzelfde bestand en lost het conflict handmatig op.
kind: template
platform: Windows en Linux
difficulty: gemiddeld
tech: [Git]
tags: [oefenopdracht, oefening, git, merge, conflict, branch, versiebeheer]
labs: [Computer met Git, Lege oefenmap]
wp: [B1-K1-W2]
status: general
source: Git | https://git-scm.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt bewust een mergeconflict en leert het te herkennen en op te lossen. Zo weet je wat je moet doen als twee collega's hetzelfde bestand wijzigen.

## De opdracht

1. Maak in een lege map een repository en een bestand instellingen.txt met de regel timeout=30. Commit het op de hoofdbranch main.
2. Maak een branch voorstel met git switch -c voorstel. Wijzig de regel naar timeout=60 en commit.
3. Ga terug naar main en wijzig dezelfde regel naar timeout=45. Commit.
4. Voeg voorstel samen in main met git merge voorstel en lees de melding.
5. Open het bestand, zoek de markeringen met <<<<<<<, ======= en >>>>>>> en kies de definitieve waarde. Verwijder alle markeringen.
6. Markeer het bestand als opgelost met git add en rond af met git commit.

## Beoordelingscriteria

- Er is een echt conflict ontstaan.
- Het eindbestand bevat geen markeringen meer.
- git log --oneline --graph toont de samenvoeging.

## Verwachte uitkomst

Een repository met een samenvoegcommit en één definitieve waarde in instellingen.txt.

```bash change
git init
git add instellingen.txt
git commit -m "Eerste versie"
git switch -c voorstel
git switch main
git merge voorstel
git status
```

Bij een oudere Git kan de standaardbranch master heten. Gebruik dan git branch -M main na de eerste commit.

## Controle achteraf

- git status meldt dat de werkmap schoon is.
- grep -n "<<<<<<<" instellingen.txt geeft geen resultaat.
- Je kunt uitleggen waarom Git het conflict niet zelf kon oplossen.
---
id: oefen-cisco-dhcp-pool-router
title: Oefenopdracht: Een DHCP-pool met uitgesloten adressen inrichten op een Cisco-router
category: oefenopdrachten
subcategory: cisco
description: Je configureert een pool met gateway en DNS en controleert de uitgegeven bindingen.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, DHCP]
tags: [oefenopdracht, oefening, cisco, dhcp, pool, excluded-address, router]
labs: [Cisco Packet Tracer (.pkt-bestand), Router met LAN-interface, Een of twee clients op DHCP]
wp: [B1-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je laat een router IP-adressen uitdelen aan clients in het LAN, zonder dat adressen van servers en de gateway worden uitgegeven.

## De opdracht

1. Geef de LAN-interface van de router het adres 192.168.10.1/24 en zet hem aan.
2. Sluit met ip dhcp excluded-address de adressen 192.168.10.1 tot en met 192.168.10.20 uit.
3. Maak een pool met de naam LAN10 voor het netwerk 192.168.10.0/24, met de router als default-router en 192.168.10.5 als DNS-server.
4. Zet een client op DHCP en controleer welk adres hij krijgt.
5. Bekijk de bindingen en de poolstatistieken op de router.

## Beoordelingscriteria

- De client krijgt een adres boven 192.168.10.20.
- Gateway en DNS-server staan correct op de client.
- De uitgesloten adressen komen niet voor in de bindingen.

## Verwachte uitkomst

Een werkende DHCP-pool en een overzicht van de uitgegeven bindingen.

```cisco change
ip dhcp excluded-address 192.168.10.1 192.168.10.20
ip dhcp pool LAN10
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 192.168.10.5
```

```cisco safe
show ip dhcp binding
show ip dhcp pool
```

## Controle achteraf

- Controleer op de client met ipconfig /all of ip addr dat adres, gateway en DNS kloppen.
- Controleer met show running-config | section dhcp dat de uitsluiting en de pool beide in de configuratie staan.
- Beschrijf wat er gebeurt als je de uitsluiting vergeet en een server al 192.168.10.10 gebruikt.
---
id: oefen-cisco-switch-poorten-uitschakelen
title: Oefenopdracht: Ongebruikte switchpoorten uitschakelen en in een apart VLAN plaatsen
category: oefenopdrachten
subcategory: cisco
description: Je beveiligt vrije poorten met shutdown en een niet-gebruikt VLAN en documenteert dit.
kind: template
platform: Cisco IOS
difficulty: beginner
tech: [Cisco IOS, VLAN]
tags: [oefenopdracht, oefening, cisco, switch, vlan, shutdown, beveiliging, hardening]
labs: [Cisco Packet Tracer (.pkt-bestand), Switch met enkele vrije poorten]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een poort die niet gebruikt wordt, hoort niet bruikbaar te zijn. Je zet vrije poorten uit en plaatst ze in een apart VLAN, zodat niemand ongemerkt een apparaat op het bedrijfsnetwerk aansluit.

## De opdracht

1. Bekijk met show interfaces status welke poorten niet verbonden zijn. Noteer het poortbereik, bijvoorbeeld GigabitEthernet0/10 tot en met 0/24.
2. Maak VLAN 999 met de naam PARKEREN. Gebruik dit VLAN nergens anders voor.
3. Zet de vrije poorten met switchport mode access in VLAN 999.
4. Geef de poorten een beschrijving en zet ze uit met shutdown.
5. Controleer het resultaat en maak een tabel met poort, VLAN, status en beschrijving.

## Beoordelingscriteria

- Alleen ongebruikte poorten zijn aangepast.
- De poorten staan in VLAN 999 en zijn administratief uitgeschakeld.
- De documentatie komt overeen met de uitvoer van de switch.

## Verwachte uitkomst

Een switch waarop vrije poorten uit staan in een eigen VLAN, plus een tabel in je verslag.

```cisco change
vlan 999
 name PARKEREN
interface range GigabitEthernet0/10 - 24
 description NIET-GEBRUIKT
 switchport mode access
 switchport access vlan 999
 shutdown
```

```cisco safe
show interfaces status
show vlan brief
```

## Controle achteraf

- show interfaces status toont de poorten als disabled.
- show vlan brief toont de poorten onder VLAN 999.
- Sluit een apparaat aan op een van de poorten en controleer dat er geen verbinding komt.
---
id: oefen-cisco-ntp-klok
title: Oefenopdracht: NTP instellen op een Cisco-apparaat en de kloksynchronisatie controleren
category: oefenopdrachten
subcategory: cisco
description: Je configureert een NTP-server en tijdzone en controleert de status met show ntp.
kind: template
platform: Cisco IOS
difficulty: beginner
tech: [Cisco IOS, NTP]
tags: [oefenopdracht, oefening, cisco, ntp, klok, tijdzone, logging, synchronisatie]
labs: [Cisco-router of -switch, Bereikbare NTP-server of een tweede router als server]
wp: [B1-K2-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Logregels hebben pas waarde als de klok klopt. Je laat een apparaat zijn tijd ophalen van een NTP-server en controleert of de synchronisatie slaagt.

## De opdracht

1. Controleer de huidige tijd met show clock detail en noteer de tijdbron.
2. Stel de tijdzone in met clock timezone CET 1.
3. Wijs met ntp server een NTP-server aan. Gebruik het adres van de server uit je opdracht.
4. Wacht enkele minuten. Een eerste synchronisatie duurt vaak even.
5. Controleer met show ntp status en show ntp associations of het apparaat gesynchroniseerd is.
6. Leg uit wat de stratum-waarde en het sterretje bij de server in de associations betekenen.

## Beoordelingscriteria

- De tijdzone staat correct in de running-config.
- show ntp status meldt dat de klok gesynchroniseerd is.
- De uitleg bij stratum en het sterretje is juist.

## Verwachte uitkomst

Een apparaat met een gesynchroniseerde klok en de uitvoer van de controlecommando's in het verslag.

```cisco change
clock timezone CET 1
ntp server 192.0.2.10
```

```cisco safe
show clock detail
show ntp status
show ntp associations
```

## Controle achteraf

- show clock detail toont als bron NTP.
- show ntp associations toont een sterretje bij de server.
- Als de synchronisatie niet lukt, controleer je eerst de bereikbaarheid van de server met ping.
---
id: oefen-cisco-cdp-lldp-topologie
title: Oefenopdracht: Een netwerktopologie in kaart brengen met CDP en LLDP
category: oefenopdrachten
subcategory: cisco
description: Je tekent met de buurinformatie een schema van verbonden apparaten en poorten.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, CDP, LLDP]
tags: [oefenopdracht, oefening, cisco, cdp, lldp, topologie, documentatie, buren]
labs: [Cisco Packet Tracer (.pkt-bestand), Minstens drie verbonden Cisco-apparaten]
wp: [B1-K2-W2, B1-K1-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert dat apparaten informatie over hun buren uitwisselen en dat je daarmee een schema kunt tekenen van een netwerk dat je niet kent.

## De opdracht

1. Log in op één apparaat en voer show cdp neighbors uit. Noteer per buur de apparaatnaam, de lokale poort en de poort van de buur.
2. Gebruik show cdp neighbors detail om het IP-adres en het type van de buur te vinden.
3. Log in op de buren en herhaal dit tot je alle apparaten hebt gezien.
4. Zet LLDP aan met lldp run en bekijk de buren met show lldp neighbors.
5. Teken de topologie met apparaten, poorten en IP-adressen, en vergelijk de uitkomst van CDP en LLDP.
6. Beschrijf een reden om CDP uit te zetten op poorten naar eindgebruikers.

## Beoordelingscriteria

- Het schema bevat alle apparaten en beide poortnamen per verbinding.
- De IP-adressen komen uit de detail-uitvoer.
- Het verschil tussen CDP en LLDP is genoemd: CDP is een Cisco-protocol, LLDP is een open standaard.

## Verwachte uitkomst

Een topologieschema en een korte vergelijking van de uitvoer van CDP en LLDP.

```cisco safe
show cdp neighbors
show cdp neighbors detail
show lldp neighbors
```

```cisco change
configure terminal
lldp run
```

## Controle achteraf

- Elke verbinding in je schema komt van beide kanten overeen.
- Controleer met een ping dat de gevonden IP-adressen bereikbaar zijn.
- Noteer apparaten die alleen met LLDP zichtbaar zijn, zoals niet-Cisco-apparatuur.
