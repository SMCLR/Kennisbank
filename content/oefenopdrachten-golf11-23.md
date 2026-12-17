---
id: oefenopdracht-cisco-gre-tunnel-vestigingen
title: Oefenopdracht: Twee vestigingen koppelen met een GRE-tunnel
category: oefenopdrachten
subcategory: cisco
description: Je bouwt een GRE-tunnel tussen twee routers en routeert de interne netwerken over de tunnel.
kind: template
platform: Cisco Packet Tracer
difficulty: gemiddeld
tech: [Cisco IOS, GRE, Packet Tracer]
tags: [oefenopdracht, oefening, gre, tunnel, routering, cisco]
labs: [Packet Tracer met twee routers, twee switches en twee pc's]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je koppelt twee vestigingen via een GRE-tunnel en laat verkeer tussen de interne netwerken over die tunnel lopen. Je ziet dat GRE een virtuele verbinding maakt, maar het verkeer niet versleutelt.

## De opdracht

Gebruik de volgende adressering.

| Onderdeel | Adres |
|---|---|
| WAN-link R1 (Gi0/0) | 203.0.113.1/30 |
| WAN-link R2 (Gi0/0) | 203.0.113.2/30 |
| LAN vestiging 1 (R1 Gi0/1) | 192.168.1.0/24 |
| LAN vestiging 2 (R2 Gi0/1) | 192.168.2.0/24 |
| Tunnel0 R1 / R2 | 10.0.0.1/30 / 10.0.0.2/30 |

1. Configureer de interfaces en geef de pc's een adres en gateway.
2. Maak op R1 de tunnel aan:

```text
interface Tunnel0
 ip address 10.0.0.1 255.255.255.252
 tunnel source GigabitEthernet0/0
 tunnel destination 203.0.113.2
 no shutdown
```

3. Maak op R2 het spiegelbeeld: eigen tunneladres 10.0.0.2, bestemming 203.0.113.1.
4. Voeg op beide routers een statische route toe naar het LAN aan de andere kant, met het tunneladres van de andere router als next hop. Op R1 is dat `ip route 192.168.2.0 255.255.255.0 10.0.0.2`.
5. Ping van PC1 naar PC2.

## Beoordelingscriteria

- Tunnel0 staat op beide routers op up/up.
- De routes naar de externe LAN's verwijzen naar het tunneladres en niet naar het WAN-adres.
- PC1 bereikt PC2.
- Je legt uit waarom een aanvaller op de WAN-link de inhoud van de pakketten kan lezen.

## Controle achteraf

Voer `show interfaces tunnel 0` uit en controleer de tunnelbron en -bestemming. Met `show ip route` zie je de statische route via 10.0.0.2. Een traceroute van PC1 naar PC2 toont het tunneladres 10.0.0.2 als hop.
---
id: oefenopdracht-cisco-ipsec-site-to-site
title: Oefenopdracht: Een site-to-site IPsec-VPN inrichten in Packet Tracer
category: oefenopdrachten
subcategory: cisco
description: Je configureert ISAKMP- en IPsec-beleid met een crypto map en controleert de tunnel met show crypto-commando's.
kind: template
platform: Cisco Packet Tracer
difficulty: gevorderd
tech: [Cisco IOS, IPsec, ISAKMP, Packet Tracer]
tags: [oefenopdracht, oefening, ipsec, vpn, crypto-map, isakmp, cisco]
labs: [Packet Tracer met twee routers (Cisco 1941) en twee pc's]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je versleutelt het verkeer tussen twee LAN's met een site-to-site IPsec-VPN. Je gebruikt dezelfde topologie als bij een gewone routeerde koppeling: WAN-link 203.0.113.0/30, LAN's 192.168.1.0/24 en 192.168.2.0/24.

## De opdracht

1. Zorg dat de pc's elkaar zonder VPN kunnen pingen.
2. Activeer indien nodig de beveiligingsfuncties op beide routers (op een 1941 in Packet Tracer):

```text
license boot module c1900 technology-package securityk9
```

Sla de configuratie op en herstart de router.

3. Maak op R1 het ISAKMP-beleid en de sleutel. Gebruik een eigen sleutel en schrijf die nooit in je documentatie op:

```text
crypto isakmp policy 10
 encryption aes 256
 authentication pre-share
 group 2
crypto isakmp key <wachtwoord> address 203.0.113.2
```

4. Definieer het te versleutelen verkeer en de transformset:

```text
access-list 110 permit ip 192.168.1.0 0.0.0.255 192.168.2.0 0.0.0.255
crypto ipsec transform-set TS esp-aes 256 esp-sha-hmac
```

5. Koppel alles in een crypto map en pas die toe op de WAN-interface:

```text
crypto map CMAP 10 ipsec-isakmp
 set peer 203.0.113.2
 set transform-set TS
 match address 110
interface GigabitEthernet0/0
 crypto map CMAP
```

6. Configureer R2 als spiegelbeeld: de peer is 203.0.113.1 en de toegangslijst heeft bron en bestemming omgedraaid.
7. Ping van PC1 naar PC2. Het eerste pakket kan verloren gaan terwijl de tunnel opbouwt.

## Beoordelingscriteria

- Beide routers gebruiken dezelfde ISAKMP-instellingen en dezelfde sleutel.
- De toegangslijsten zijn elkaars spiegelbeeld.
- De crypto map staat op de WAN-interface.

## Controle achteraf

Voer `show crypto isakmp sa` uit en zoek de status QM_IDLE. Met `show crypto ipsec sa` zie je dat de tellers van encaps en decaps oplopen na een ping.
---
id: oefenopdracht-cisco-wlc-wlan-aanmaken
title: Oefenopdracht: Een WLAN met WPA2-PSK aanmaken op een wireless LAN controller
category: oefenopdrachten
subcategory: cisco
description: Je maakt in Packet Tracer een WLAN aan op een WLC, koppelt het aan een VLAN en laat een lichtgewicht access point het uitzenden.
kind: template
platform: Cisco Packet Tracer
difficulty: gemiddeld
tech: [Cisco WLC, WPA2, VLAN, Packet Tracer]
tags: [oefenopdracht, oefening, wlc, wlan, wpa2, access-point, cisco]
labs: [Packet Tracer met een WLC, een lichtgewicht access point, een switch en een draadloze client]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je richt een draadloos netwerk in dat centraal op een controller wordt beheerd. Je koppelt het WLAN aan een VLAN en laat een client verbinden met WPA2-PSK.

## De opdracht

1. Plaats een WLC, een lichtgewicht access point (LAP) en een switch. Geef de WLC een vast adres en zet het LAP in hetzelfde subnet, zodat het de controller kan vinden.
2. Open de beheerpagina van de WLC in de browser van een pc en meld je aan met de beheerdersaccount die je voor de WLC hebt ingesteld.
3. Maak een dynamische interface voor het gebruikersnetwerk:
   - Ga naar Controller en dan Interfaces en kies New.
   - Geef een naam en een VLAN-ID, bijvoorbeeld 20, en vul IP-adres, netmasker en gateway in.
4. Maak het WLAN:
   - Ga naar WLANs, kies Create New en dan Go.
   - Vul profielnaam en SSID in, bijvoorbeeld Kantoor-WiFi.
   - Zet op het tabblad General de status op Enabled en kies bij Interface de interface uit stap 3.
   - Kies bij Security en dan Layer 2 de optie WPA+WPA2, met WPA2 Policy en AES, en bij Auth Key Mgmt de optie PSK. Vul een wachtwoordzin in als `<wachtwoord>`.
5. Controleer onder Wireless dat het LAP bij de controller is aangemeld.
6. Verbind een draadloze client met de SSID en test de verbinding.

## Beoordelingscriteria

- Het WLAN staat op Enabled en gebruikt WPA2 met AES en PSK.
- Het WLAN is gekoppeld aan de dynamische interface met het juiste VLAN.
- De client krijgt een adres uit het VLAN-subnet.
- Je legt uit waarom je de wachtwoordzin niet in de SSID-naam zet.

## Controle achteraf

Open het overzicht van de WLANs en controleer dat de status Enabled is en de beveiliging WPA2 toont. Open het overzicht van de clients op de WLC en zoek je client met het juiste IP-adres.
---
id: oefenopdracht-audit-beveiligingsgroepen-wijzigingen
title: Oefenopdracht: Wijzigingen in beveiligingsgroepen auditen en terugvinden in het logboek
category: oefenopdrachten
subcategory: security
description: Je schakelt auditing op groepsbeheer in en vindt toevoegingen aan beheerdersgroepen terug via de gebeurtenis-ID's 4728 en 4732.
kind: template
platform: Windows Server
difficulty: gemiddeld
tech: [Windows Server, auditpol, Event Viewer, PowerShell]
tags: [oefenopdracht, oefening, audit, beveiligingsgroepen, event-id, logboek]
labs: [Windows Server-VM, lid van het domein of een standalone server met een testaccount]
wp: [B1-K3-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je zorgt dat wijzigingen in beveiligingsgroepen worden vastgelegd en leert ze terug te vinden. Zo zie je wie wanneer iemand aan een beheerdersgroep toevoegde.

## De opdracht

1. Controleer de huidige instelling in een verhoogde prompt:

```text
auditpol /get /subcategory:"Security Group Management"
```

2. Schakel auditing in voor geslaagde en mislukte pogingen:

```text
auditpol /set /subcategory:"Security Group Management" /success:enable /failure:enable
```

3. Maak een testaccount en voeg het toe aan de lokale groep Administrators:

```powershell
net user TestBeheer <wachtwoord> /add
net localgroup Administrators TestBeheer /add
```

4. Zoek de gebeurtenis in het Security-logboek:

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4728,4732} -MaxEvents 5 |
    Format-List TimeCreated, Id, Message
```

5. Lees in het bericht welke groep is gewijzigd, welk account is toegevoegd en welk account de wijziging deed.
6. Verwijder het testaccount weer met `net user TestBeheer /delete`.

| Gebeurtenis-ID | Betekenis |
|---|---|
| 4728 | Lid toegevoegd aan een globale groep met beveiliging |
| 4732 | Lid toegevoegd aan een lokale groep met beveiliging |

## Beoordelingscriteria

- Auditing op Security Group Management staat op success en failure.
- Je vindt de gebeurtenis 4732 voor de toevoeging aan Administrators.
- Je noemt het account dat de wijziging uitvoerde en het toegevoegde account.
- Je legt uit waarom het Security-logboek groot genoeg moet zijn om gebeurtenissen te bewaren.

## Controle achteraf

Voer `auditpol /get` opnieuw uit en bevestig dat Success and Failure wordt getoond. Controleer dat het testaccount niet meer bestaat met `net user`.
---
id: oefenopdracht-applocker-auditmodus
title: Oefenopdracht: AppLocker-regels testen in auditmodus voordat ze worden afgedwongen
category: oefenopdrachten
subcategory: security
description: Je maakt standaardregels plus een blokkeerregel, draait die in auditmodus en beoordeelt de gelogde gebeurtenissen.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [AppLocker, Group Policy, Event Viewer]
tags: [oefenopdracht, oefening, applocker, auditmodus, toepassingsbeheer, logboek]
labs: [Windows 10 of 11 Enterprise of Education, lokale beheerder]
wp: [B1-K3-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je test applicatiebeheer veilig. In auditmodus wordt niets geblokkeerd, maar wel gelogd wat geblokkeerd zou worden. Zo voorkom je dat een regel werkende software uitschakelt.

## De opdracht

> Waarschuwing: zet de regelverzameling pas op Enforce Rules als de logboeken geen onverwachte blokkades meer tonen. Een foute afgedwongen regel kan programma's en zelfs het opstarten van gebruikers blokkeren.

1. Start de service Application Identity, die AppLocker nodig heeft:

```text
sc.exe config appidsvc start= auto
sc.exe start appidsvc
```

2. Open de lokale beveiligingsbeleidseditor (secpol.msc) en ga naar Application Control Policies en dan AppLocker.
3. Kies bij Executable Rules de optie Create Default Rules.
4. Maak een extra regel van het type Deny voor een uitvoerbaar bestand in een gebruikersmap, bijvoorbeeld een kopie van een programma in je Downloads-map.
5. Kies bij AppLocker Properties de instelling Audit only voor de Executable rules.
6. Start het geblokkeerde programma en een gewoon programma, zoals Kladblok.
7. Lees de gebeurtenissen:

```powershell
Get-WinEvent -LogName 'Microsoft-Windows-AppLocker/EXE and DLL' -MaxEvents 10 |
    Format-Table TimeCreated, Id, Message -AutoSize
```

| Gebeurtenis-ID | Betekenis |
|---|---|
| 8002 | Programma zou zijn toegestaan |
| 8003 | Programma zou zijn geblokkeerd (alleen gelogd) |
| 8004 | Programma is geblokkeerd (afdwingmodus) |

## Beoordelingscriteria

- De standaardregels en de blokkeerregel staan in de lijst.
- Het testprogramma start nog wel, maar veroorzaakt een gebeurtenis 8003.
- Kladblok veroorzaakt een gebeurtenis 8002.
- Je noemt wat je controleert voordat je overschakelt naar afdwingen.

## Controle achteraf

Controleer dat de regelverzameling nog op Audit only staat en dat Application Identity draait met `sc.exe query appidsvc`.
---
id: oefenopdracht-veracrypt-container-maken
title: Oefenopdracht: Een versleutelde container maken met VeraCrypt voor gevoelige bestanden
category: oefenopdrachten
subcategory: security
description: Je maakt een container met een sterke wachtwoordzin, koppelt die als station en controleert dat de inhoud zonder koppelen onleesbaar is.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [VeraCrypt, PowerShell]
tags: [oefenopdracht, oefening, veracrypt, versleuteling, container, wachtwoordzin]
labs: [Windows 10 of 11 met VeraCrypt geïnstalleerd]
wp: [B1-K3-W1]
status: general
source: VeraCrypt | https://veracrypt.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je beschermt gevoelige bestanden in een versleutelde container. Je ziet dat de inhoud alleen bruikbaar is als de container is gekoppeld.

## De opdracht

> Waarschuwing: er bestaat geen herstelmogelijkheid voor een vergeten wachtwoord. Bewaar de wachtwoordzin in een wachtwoordkluis en gebruik deze oefening alleen met nepbestanden.

1. Start VeraCrypt en kies Create Volume.
2. Kies Create an encrypted file container en dan Standard VeraCrypt volume.
3. Geef een bestandsnaam op, bijvoorbeeld `kluis.hc` in je documentenmap.
4. Laat het encryptie-algoritme op AES en de hash op SHA-512 staan.
5. Kies een kleine grootte van 10 MB.
6. Voer een lange wachtwoordzin in van minstens vier woorden en schrijf die niet in je documentatie op.
7. Beweeg de muis willekeurig in het venster en kies Format.
8. Koppel de container: kies een vrije stationsletter, klik op Select File, kies `kluis.hc` en klik op Mount.
9. Zet een nepbestand met bijvoorbeeld de tekst "klantlijst" in het nieuwe station.
10. Ontkoppel het station met Dismount.
11. Bekijk het containerbestand zonder te koppelen:

```powershell
Format-Hex -Path "$HOME\Documents\kluis.hc" | Select-Object -First 5
```

## Beoordelingscriteria

- De container is 10 MB groot en gebruikt AES.
- Het nepbestand is leesbaar als het station is gekoppeld.
- In de hexweergave staat geen leesbare tekst of bestandsstructuur.
- Je legt uit wat er met de gegevens gebeurt als de wachtwoordzin kwijtraakt.

## Controle achteraf

Controleer dat de stationsletter na Dismount verdwenen is in Verkenner. Koppel de container opnieuw met de wachtwoordzin en controleer dat het nepbestand er nog staat.
---
id: oefenopdracht-afgeschreven-apparatuur-veilig-afvoeren
title: Oefenopdracht: Afgeschreven apparatuur veilig wissen en de afvoer vastleggen
category: oefenopdrachten
subcategory: security
description: Je kiest per opslagmedium een passende wismethode en legt de afvoer met serienummers en een vernietigingsverklaring vast.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [PowerShell, NIST SP 800-88]
tags: [oefenopdracht, oefening, afvoer, dataverwijdering, serienummer, vernietigingsverklaring]
labs: [Windows 10 of 11 pc met een of meer schijven, lijst met fictieve afgeschreven apparaten]
wp: [B1-K3-W2]
status: general
source: NIST | https://www.nist.gov/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je zorgt dat afgeschreven apparatuur geen bedrijfsgegevens meer bevat en dat je kunt aantonen wat er met elk medium is gebeurd.

## De opdracht

> Waarschuwing: wissen is onomkeerbaar. Voer in deze oefening geen wisopdracht uit op een schijf. Je maakt alleen het plan en de administratie.

1. Lees de eigenschappen van de schijven in de pc af:

```powershell
Get-PhysicalDisk | Select-Object FriendlyName, SerialNumber, MediaType, Size
```

2. Kies per medium een methode uit de tabel en onderbouw die in een zin.

| Medium | Passende methode |
|---|---|
| Harde schijf (HDD) | Volledig overschrijven, of fysiek vernietigen |
| SSD en NVMe | Secure erase of cryptografisch wissen met de tool van de fabrikant, of fysiek vernietigen |
| Schijf met bijzonder gevoelige gegevens | Fysiek vernietigen |
| Telefoon of tablet | Fabrieksreset met versleutelde opslag, daarna uit het beheersysteem halen |

3. Leg uit waarom alleen formatteren of een bestand verwijderen niet genoeg is, en waarom overschrijven van vrije ruimte bij een SSD onbetrouwbaar kan zijn.
4. Maak een afvoerregister met per apparaat de kolommen: merk en type, serienummer van het apparaat, serienummer van de schijf, wismethode, uitvoerder, datum en bestemming.
5. Stel een vernietigingsverklaring op met de naam van de uitvoerder of het bedrijf, de datum, de lijst met serienummers en een handtekening.

## Beoordelingscriteria

- Elk medium heeft een methode die bij het type past.
- Het register bevat per schijf een serienummer.
- De verklaring verwijst naar dezelfde serienummers als het register.
- Je noemt NIST SP 800-88 als richtlijn voor het wissen van media.

## Controle achteraf

Vergelijk de serienummers uit het register met de uitvoer van Get-PhysicalDisk en met de verklaring. Ze moeten overal gelijk zijn.
---
id: oefenopdracht-dmarc-beleid-aanscherpen
title: Oefenopdracht: Een DMARC-beleid opstellen en stapsgewijs aanscherpen van none naar reject
category: oefenopdrachten
subcategory: security
description: Je stelt SPF-, DKIM- en DMARC-records op en maakt een invoerplan aan de hand van DMARC-rapporten.
kind: template
platform: DNS
difficulty: gevorderd
tech: [SPF, DKIM, DMARC, DNS, nslookup]
tags: [oefenopdracht, oefening, dmarc, spf, dkim, e-mailbeveiliging, dns]
labs: [Een testdomein met toegang tot de DNS-zone, bijvoorbeeld example.com als voorbeeld]
wp: [B1-K3-W2]
status: general
source: DMARC.org | https://dmarc.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je beschermt een domein tegen vervalste afzenders. Je begint zonder risico met een beleid dat alleen meet en scherpt dat stap voor stap aan.

## De opdracht

1. Maak een SPF-record voor het domein. Neem alleen de systemen op die in jouw naam mogen mailen:

```text
example.com. TXT "v=spf1 include:_spf.maildienst.example -all"
```

2. Maak een DKIM-record onder de selector van je maildienst. De publieke sleutel krijg je van de dienst:

```text
selector1._domainkey.example.com. TXT "v=DKIM1; k=rsa; p=<publieke sleutel>"
```

3. Start met een DMARC-record dat alleen meet:

```text
_dmarc.example.com. TXT "v=DMARC1; p=none; rua=mailto:dmarc-rapporten@example.com"
```

4. Controleer de records:

```text
nslookup -type=TXT _dmarc.example.com
```

5. Werk het invoerplan uit en bepaal na elke fase aan de hand van de rapporten of alle legitieme afzenders slagen voor SPF of DKIM met uitlijning.

| Fase | Beleid | Duur |
|---|---|---|
| 1 | p=none | Enkele weken, rapporten lezen |
| 2 | p=quarantine met pct=25 | Een of twee weken |
| 3 | p=quarantine met pct=100 | Een paar weken |
| 4 | p=reject | Blijvend, rapporten blijven lezen |

6. Beschrijf wat je doet als een rapport een legitieme afzender toont die faalt, bijvoorbeeld een nieuwsbriefdienst.

## Beoordelingscriteria

- SPF eindigt op -all en bevat geen onnodige afzenders.
- Het DMARC-record bevat een rua-adres.
- Het plan gaat niet naar reject voordat legitieme afzenders slagen.
- Je legt uit dat aggregaatrapporten in XML worden verstuurd en met een tool leesbaar worden gemaakt.

## Controle achteraf

Voer de nslookup opnieuw uit voor de SPF-, DKIM- en DMARC-records. Elke opvraging moet de tekst van je record tonen.
---
id: oefenopdracht-fysieke-beveiligingsronde
title: Oefenopdracht: Een fysieke beveiligingsronde door een kantoor uitvoeren met een checklist
category: oefenopdrachten
subcategory: security
description: Je controleert clean desk, schermvergrendeling, toegang tot de serverruimte en printerlades en rapporteert de bevindingen.
kind: template
platform: Kantoor
difficulty: beginner
tech: [Checklist, Rapportage]
tags: [oefenopdracht, oefening, fysieke-beveiliging, clean-desk, serverruimte, rapportage]
labs: [Een kantoor of schoolgebouw, met toestemming van de verantwoordelijke]
wp: [B1-K3-W1]
status: unverified
---
## Doel

Digitale beveiliging faalt als gebouw en werkplek open staan. Je loopt een ronde langs de fysieke maatregelen en legt vast wat niet in orde is.

## De opdracht

> Waarschuwing: maak alleen een ronde met toestemming van de verantwoordelijke. Raak niets aan, open geen laden en neem geen documenten mee. Noteer alleen wat je ziet.

1. Bereid een checklist voor met de volgende onderdelen en vul per onderdeel in: in orde, niet in orde of niet te beoordelen.

| Onderdeel | Vraag |
|---|---|
| Clean desk | Liggen er documenten, wachtwoordbriefjes of USB-sticks open op bureaus? |
| Schermvergrendeling | Staan schermen vergrendeld bij lege werkplekken? |
| Serverruimte | Is de deur dicht en op slot, en staat de sleutel of pas onder beheer? |
| Printers | Liggen er afdrukken in de uitvoerlade of gevoelige papieren in de bak? |
| Vernietiging | Staat er een afgesloten bak voor vertrouwelijk papier? |
| Bezoekers | Dragen bezoekers een pas en worden ze begeleid? |
| Kabels en poorten | Zijn netwerkpoorten in publieke ruimtes afgesloten of uitgeschakeld? |

2. Loop de ronde in een vaste volgorde en noteer per bevinding tijd, plek en onderdeel. Maak geen foto's van personen.
3. Beoordeel elke bevinding als laag, midden of hoog risico.
4. Schrijf een korte rapportage met de belangrijkste drie bevindingen, het risico en een voorstel voor verbetering. Noem geen personen.

## Beoordelingscriteria

- De checklist is voor alle onderdelen ingevuld.
- Elke bevinding heeft een plek, tijd en risico.
- De verbetervoorstellen zijn concreet, bijvoorbeeld automatische schermvergrendeling na een korte tijd.
- De rapportage bevat geen namen van medewerkers.

## Controle achteraf

Controleer dat de rapportage aan de verantwoordelijke is voorgelegd en dat elke bevinding een eigenaar en een datum voor herstel heeft.
---
id: oefenopdracht-conditional-access-alleen-rapporteren
title: Oefenopdracht: Een Conditional Access-beleid eerst in de rapportagemodus testen
category: oefenopdrachten
subcategory: security
description: Je maakt een beleid dat aanmeldingen van buiten toegestane landen blokkeert en beoordeelt het effect in de aanmeldlogboeken voordat het wordt ingeschakeld.
kind: template
platform: Microsoft Entra ID
difficulty: gevorderd
tech: [Microsoft Entra ID, Conditional Access]
tags: [oefenopdracht, oefening, conditional-access, entra, rapportagemodus, aanmeldlogboeken]
labs: [Microsoft Entra-tenant met Entra ID P1 en een testgebruiker]
wp: [B1-K3-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je test een Conditional Access-beleid zonder gebruikers te blokkeren. In de rapportagemodus wordt het beleid beoordeeld en gelogd, maar niet afgedwongen.

## De opdracht

> Waarschuwing: sluit in elk beleid dat toegang blokkeert minimaal een noodtoegangsaccount en je eigen beheerdersaccount uit. Anders kun je jezelf buitensluiten.

1. Maak een benoemde locatie: ga in het Entra-beheercentrum naar Conditional Access en dan Named locations en maak een Countries location met de landen waar je organisatie werkt.
2. Maak een nieuw beleid met een duidelijke naam, bijvoorbeeld Blokkeer buiten toegestane landen.
3. Kies bij Users de testgroep als doel en sluit het noodtoegangsaccount uit.
4. Kies bij Target resources de optie All cloud apps.
5. Kies bij Conditions en dan Locations: neem Any location op en sluit de benoemde locatie uit stap 1 uit.
6. Kies bij Grant de optie Block access.
7. Zet Enable policy op Report-only en sla het beleid op.
8. Laat de testgebruiker enkele keren aanmelden en bekijk daarna de aanmeldlogboeken: open een aanmelding, ga naar het tabblad Report-only en lees of het beleid zou zijn toegepast.
9. Noteer hoeveel aanmeldingen het beleid zou hebben geblokkeerd en of er legitieme aanmeldingen bij zitten, bijvoorbeeld van medewerkers op reis.

## Beoordelingscriteria

- Het beleid staat op Report-only en sluit het noodtoegangsaccount uit.
- Je vindt in de aanmeldlogboeken de uitkomst van het beleid.
- Je beschrijft wat je aanpast voordat je het beleid inschakelt, zoals extra landen of uitzonderingen.
- Je legt uit waarom je een blokkerend beleid nooit direct op alle gebruikers inschakelt.

## Controle achteraf

Open het beleid en controleer dat de status nog Report-only is. Controleer dat het noodtoegangsaccount en jouw beheerdersaccount in de uitsluitingen staan.
