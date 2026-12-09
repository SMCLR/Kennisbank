---
id: windows-netsh-wlan-profielen-beheren
title: Wifi-profielen op Windows beheren met netsh wlan
category: netwerken
subcategory: Wi-Fi en draadloos
description: Laat zien hoe je met netsh wlan opgeslagen wifi-profielen bekijkt, exporteert, importeert en verwijdert, en hoe je de actuele wifi-verbinding uitleest.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Netwerken, Windows, Wi-Fi]
tags: [netsh-wlan, wifi-profiel, export, import, ssid, bssid, signaalsterkte, windows, draadloos]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een laptop die steeds met het verkeerde netwerk verbindt opschonen, of een wifi-profiel op een nieuwe laptop zetten zonder het wachtwoord opnieuw te typen.

## Actuele verbinding

```powershell
netsh wlan show interfaces
```

Je ziet hier de SSID, de BSSID (het MAC-adres van het access point), het kanaal, de radiostandaard en het signaal in procenten.

## Profielen bekijken, exporteren en importeren

```powershell
netsh wlan show profiles
netsh wlan show profile name="Kantoor"
netsh wlan export profile name="Kantoor" folder=C:\temp
netsh wlan add profile filename="C:\temp\Wi-Fi-Kantoor.xml"
```

Met `key=clear` achter `show profile` of `export profile` komt de netwerksleutel leesbaar in beeld of in het XML-bestand. Gebruik dat alleen op je eigen apparaat, verwijder het bestand daarna en deel het nooit.

## Profielen verwijderen en volgorde

```powershell
netsh wlan delete profile name="Oud-Gastnetwerk"
netsh wlan set profileorder name="Kantoor" interface="Wi-Fi" priority=1
```

## Veelvoorkomende fouten

- De laptop kiest een gastnetwerk met een sterker signaal. Verwijder het profiel of verlaag de prioriteit.
- Een profiel dat via Intune of GPO is uitgerold, kan niet met de hand worden verwijderd; het komt terug bij de volgende synchronisatie.

## Controle achteraf

- Controleer met `netsh wlan show profiles` dat alleen de gewenste netwerken over zijn.
- Verbreek en herstel de verbinding en controleer met `show interfaces` dat de juiste SSID wordt gekozen.
---
id: windows-wlanreport-wifi-storingsrapport
title: Wifi-storingen analyseren met het Windows WLAN-rapport (wlanreport)
category: netwerken
subcategory: Wi-Fi en draadloos
description: Legt uit hoe je met netsh wlan show wlanreport een HTML-rapport maakt van de wifi-sessies van de afgelopen dagen en hoe je verbindingsverlies en de oorzaak daarvan afleest.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Netwerken, Windows, Wi-Fi]
tags: [wlanreport, wifi, disconnect, storing, rapport, sessies, windows, draadloos, troubleshooting]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een melding "mijn wifi valt steeds weg" achteraf zien wanneer en waarom de verbinding verbrak, zonder dat het probleem op dat moment zichtbaar hoeft te zijn.

## Rapport maken

Open een beheerdersprompt:

```powershell
netsh wlan show wlanreport
```

Het rapport staat daarna in:

```text
C:\ProgramData\Microsoft\Windows\WlanReport\wlan-report-latest.html
```

Open het bestand in een browser.

## Wat staat erin

- **Grafiek bovenaan:** elke wifi-sessie als balk. Rode markeringen zijn fouten of verbroken verbindingen.
- **Sessies:** per verbinding de SSID, de duur en de reden van het verbreken.
- **Systeemgebeurtenissen:** slaapstand en ontwaken. Valt de wifi steeds weg na de slaapstand, dan wijst dat naar energiebeheer van de netwerkkaart.
- **Netwerkadapters:** stuurprogrammaversie en datum.

## Interpretatie

| Patroon | Waarschijnlijke oorzaak |
| --- | --- |
| Verbreking direct na ontwaken | Energiebeheer van de adapter of stuurprogramma |
| Veel korte sessies op hetzelfde SSID | Slechte dekking of roaming tussen access points |
| Verbreking met authenticatiefout | Wachtwoord gewijzigd, of RADIUS/certificaatprobleem |
| Problemen sinds een bepaalde datum | Recente update van stuurprogramma of Windows |

## Controle achteraf

- Maak na de oplossing een nieuw rapport en vergelijk het aantal fouten over dezelfde periode.
- Leg de datum en de oorzaak vast in de melding, zodat een vergelijkbare melding sneller wordt opgelost.
---
id: windows-ncsi-geen-internet-melding
title: Waarom Windows "Geen internet" meldt terwijl internet werkt (NCSI)
category: netwerken
subcategory: Windows-netwerk
description: Legt uit hoe de Network Connectivity Status Indicator (NCSI) bepaalt of er internet is, waarom een proxy of firewall een onterechte melding "Geen internet" geeft en hoe je dat onderzoekt.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Netwerken, Windows, HTTP, DNS, Proxy]
tags: [ncsi, geen-internet, nla, msftconnecttest, proxy, firewall, active-probing, outlook, office]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een melding "Geen internet" of een wereldbol met verbodsteken verklaren terwijl de browser gewoon werkt. Sommige programma's (zoals Office) vertrouwen op deze status en gaan offline.

## Hoe NCSI werkt

Na het verbinden doet Windows een korte test:

1. Een DNS-opzoeking van een vaste testnaam van Microsoft.
2. Een HTTP-verzoek naar `http://www.msftconnecttest.com/connecttest.txt`, met een verwachte vaste tekst als antwoord.

Lukt dat niet, dan meldt Windows "Geen internet", ook als andere websites wel werken.

## Mogelijke oorzaken

- Een proxy vereist aanmelding, en het testverzoek gaat zonder aanmelding.
- De firewall staat uitgaand HTTP (poort 80) niet toe, alleen HTTPS.
- DNS-filtering blokkeert de testnaam.
- Een captive portal heeft de gebruiker nog niet doorgelaten (dan is de melding terecht).

## Onderzoeken

```powershell
Resolve-DnsName www.msftconnecttest.com
Invoke-WebRequest http://www.msftconnecttest.com/connecttest.txt -UseBasicParsing |
  Select-Object StatusCode, Content
Get-NetConnectionProfile | Format-Table Name, IPv4Connectivity, IPv6Connectivity
```

`IPv4Connectivity` toont `Internet`, `LocalNetwork` of `NoTraffic`.

## Oplossing

Sta de testnaam en het testverzoek toe in de proxy, firewall of DNS-filter. Het actief testen uitzetten in het register of via beleid is mogelijk, maar dan verliest Windows ook de detectie van captive portals. Doe dat alleen na overleg en documenteer het.

## Controle achteraf

- Verbreek en herstel de verbinding. `Get-NetConnectionProfile` moet `Internet` tonen.
- Controleer dat Office-programma's niet meer "Offline werken" tonen.
---
id: windows-tcp-autotuning-netsh-int-tcp
title: TCP-instellingen op Windows bekijken: receive window auto-tuning en netsh int tcp
category: netwerken
subcategory: Prestaties
description: Laat zien hoe je de globale TCP-instellingen van Windows uitleest, wat receive window auto-tuning doet en waarom je oude 'tuning-tips' beter niet toepast.
kind: reference
platform: Windows 10/11 en Windows Server
difficulty: gevorderd
tech: [Netwerken, Windows, TCP, Prestaties]
tags: [tcp, autotuning, receive-window, netsh-int-tcp, get-nettcpsetting, doorvoer, latency, prestaties, window-scaling]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij trage overdrachten over grote afstand nagaan of de TCP-instellingen van Windows normaal staan, voordat je verder zoekt in het netwerk.

## Bekijken

```powershell
netsh int tcp show global
Get-NetTCPSetting | Format-Table SettingName, AutoTuningLevelLocal, CongestionProvider
```

Belangrijk is de regel **Receive Window Auto-Tuning Level**. De standaardwaarde is `normal`.

## Wat auto-tuning doet

TCP kan niet meer data onderweg hebben dan het receive window toestaat. Over een verbinding met veel vertraging (bijvoorbeeld 80 ms naar een ander continent) is een groot window nodig om de bandbreedte te benutten. Auto-tuning laat Windows het window automatisch vergroten met window scaling.

Vuistregel: benodigd window = bandbreedte × round-trip-tijd. Voor 100 Mbit/s en 80 ms is dat 100.000.000 / 8 × 0,08 = 1 MB.

## Terugzetten naar standaard

Als iemand eerder een 'tweak' heeft toegepast:

```powershell
netsh int tcp set global autotuninglevel=normal
```

## Let op

- Op internet staan oude adviezen om auto-tuning uit te zetten (`disabled`). Dat beperkt het window tot 64 KB en maakt overdrachten over afstand juist trager.
- Een oud apparaat in het pad (zoals een firewall) dat window scaling verkeerd behandelt, kan de echte oorzaak zijn. Los dat op in het netwerk, niet op elke client.

## Controle achteraf

- Meet de doorvoer voor en na met dezelfde test, bijvoorbeeld met `iperf3` of een vaste bestandsoverdracht.
- Controleer in een packet capture of de SYN-pakketten een window scale-optie bevatten.
---
id: windows-dynamische-poorten-poortuitputting
title: Dynamische (ephemeral) poorten op Windows en poortuitputting herkennen
category: netwerken
subcategory: Transportlaag
description: Legt uit welk bereik Windows gebruikt voor uitgaande bronpoorten, hoe je dat bekijkt, hoe uitputting zich toont in de logboeken en hoe je het proces vindt dat te veel verbindingen opent.
kind: troubleshooting
platform: Windows 10/11 en Windows Server
difficulty: gevorderd
tech: [Netwerken, Windows, TCP, PowerShell]
tags: [ephemeral-port, dynamicport, poortuitputting, tcp, time-wait, event-4227, event-4231, get-nettcpconnection, server]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een server die plots geen uitgaande verbindingen meer kan maken (terwijl het netwerk in orde is) onderzoeken op uitputting van bronpoorten.

## Het poortbereik

Elke uitgaande TCP-verbinding krijgt een tijdelijke bronpoort. Windows gebruikt standaard 49152 tot en met 65535: 16.384 poorten per IP-adres en protocol.

```powershell
netsh int ipv4 show dynamicport tcp
netsh int ipv4 show dynamicport udp
```

## Symptomen

- Applicaties melden time-outs of "kan geen verbinding maken", maar alleen naar buiten.
- In het logboek Systeem staan meldingen van bron **Tcpip** met ID **4227** (bronpoort recent gebruikt) of **4231** (geen vrije poort meer).

## Wie gebruikt de poorten

```powershell
Get-NetTCPConnection |
  Group-Object -Property State, OwningProcess |
  Sort-Object Count -Descending | Select-Object -First 10 Count, Name
Get-Process -Id <OwningProcess>
```

Veel verbindingen in `TimeWait` of `CloseWait` van één proces wijzen op een applicatie die verbindingen niet hergebruikt of niet netjes sluit.

## Maatregelen

1. Pak de oorzaak aan: laat de applicatie verbindingen hergebruiken (connection pooling) of netjes sluiten.
2. Tijdelijk kan het bereik worden vergroot:

```powershell
netsh int ipv4 set dynamicport tcp start=10000 num=55535
```

Controleer eerst dat geen dienst vaste poorten in dat nieuwe bereik gebruikt.

## Controle achteraf

- Volg het aantal verbindingen per proces een tijd met hetzelfde commando.
- Controleer dat er geen nieuwe 4227- of 4231-meldingen meer verschijnen.
---
id: windows-get-nettcpconnection-proces-koppelen
title: Open poorten en verbindingen aan een proces koppelen met Get-NetTCPConnection
category: netwerken
subcategory: Windows-netwerk
description: Laat zien hoe je op Windows met PowerShell ziet welke processen op welke poorten luisteren en welke verbindingen ze open hebben, als modern alternatief voor netstat -ano.
kind: command
platform: Windows 10/11 en Windows Server
difficulty: beginner
tech: [Netwerken, Windows, PowerShell, TCP, UDP]
tags: [get-nettcpconnection, get-netudpendpoint, netstat, luisterende-poort, owningprocess, proces, poort, windows, powershell]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Antwoord vinden op vragen als "welk programma luistert op poort 8080?" of "met welke servers praat dit proces?".

## Luisterende poorten met procesnaam

```powershell
Get-NetTCPConnection -State Listen |
  Select-Object LocalAddress, LocalPort, OwningProcess,
    @{ Name = 'Proces'; Expression = { (Get-Process -Id $_.OwningProcess).ProcessName } } |
  Sort-Object LocalPort | Format-Table -AutoSize
```

## Eén poort opzoeken

```powershell
Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue
Get-NetUDPEndpoint -LocalPort 53 -ErrorAction SilentlyContinue
```

## Actieve verbindingen van één proces

```powershell
$id = (Get-Process -Name chrome | Select-Object -First 1).Id
Get-NetTCPConnection -OwningProcess $id -State Established |
  Format-Table LocalPort, RemoteAddress, RemotePort
```

## Vergelijking met netstat

| Taak | Klassiek | PowerShell |
| --- | --- | --- |
| Alles met proces-ID | `netstat -ano` | `Get-NetTCPConnection` |
| Met programmanaam | `netstat -b` (beheerder) | berekende kolom zoals hierboven |
| UDP-poorten | `netstat -ano -p udp` | `Get-NetUDPEndpoint` |

## Let op

- `LocalAddress` `0.0.0.0` of `::` betekent: luistert op alle adressen. `127.0.0.1` betekent: alleen lokaal bereikbaar.
- Proces-ID 4 is het systeem (bijvoorbeeld SMB of http.sys). Dan moet je verder zoeken met `netsh http show servicestate`.

## Controle achteraf

- Stop het gevonden programma of de dienst en controleer dat de poort uit de lijst verdwijnt.
