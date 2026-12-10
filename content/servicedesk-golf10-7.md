---
id: sd-net-captive-portal-hotel-trein-opent-niet
title: Inlogpagina van openbare Wi-Fi (hotel, trein, ziekenhuis) opent niet
category: servicedesk
subcategory: Netwerkstoringen
description: Los het probleem op waarbij een gebruiker wel verbonden is met een openbaar Wi-Fi-netwerk maar de captive portal-inlogpagina niet automatisch verschijnt.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Wi-Fi, Captive Portal, DNS, Browser]
tags: [wifi, captive portal, inlogpagina, hotel, trein, openbaar netwerk, HSTS, msftconnecttest, geen internet, thuiswerken]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-wifi-geen-internet-wel-verbonden-diagnosepad, wifi-problemen-diagnosepad, sd-net-dns-oude-website-cache-legen, sd-net-hotspot-telefoon-tethering-noodoplossing]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers die onderweg werken in een hotel, trein, ziekenhuis of congreslocatie verbinden met het openbare Wi-Fi-netwerk, maar krijgen geen internet omdat de inlog- of akkoordpagina (captive portal) niet opent. Met dit stappenplan dwing je de omleiding veilig af zonder beveiligingsinstellingen van de browser te verzwakken.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Browser toont certificaatfout of HSTS-blokkade | Gebruiker opent een HTTPS-site (zoals Google of Microsoft 365) die omleiding weigert | Open een onversleutelde HTTP-testpagina zoals `http://neverssl.com` |
| Windows toont wereldbol-icoon zonder popup | NCSI-detectie of automatisch openen van de browser is geblokkeerd | Navigeer handmatig naar `http://www.msftconnecttest.com/redirect` |
| VPN-client blijft op `Verbinden` hangen | Always-On VPN of handmatige VPN probeert verkeer te tunnelen voordat de portal is vrijgegeven | Pauzeer of verbreek de VPN tijdelijk tot de portal is geaccepteerd |
| Pagina blijft leeg of geeft `DNS_PROBE_FINISHED_NXDOMAIN` | Laptop gebruikt statische DNS-servers of DNS-over-HTTPS (DoH) | Schakel tijdelijk terug op automatische DNS (DHCP) voor het Wi-Fi-profiel |

## Stappenplan

1. Controleer of de laptop daadwerkelijk een IP-adres en standaardgateway van het gastnetwerk heeft gekregen via `ipconfig`.
2. Verbreek of pauzeer een actieve VPN-client tijdelijk; een captive portal kan het verkeer pas omleiden als de aanvraag rechtstreeks naar het lokale netwerk gaat.
3. Open een nieuw tabblad in Edge of Chrome (liefst een InPrivate- of incognitovenster om cache-effecten uit te sluiten) en typ exact `http://www.msftconnecttest.com/redirect` of `http://neverssl.com` in de adresbalk. Let op: gebruik `http://`, geen `https://`.
4. Accepteer de voorwaarden of vul de kamercode/voucher in op de geopende inlogpagina van het hotel of de vervoerder.
5. Werkt de omleiding nog niet, open dan het adres van de standaardgateway (vaak `http://192.168.1.1` of `http://10.0.0.1`) dat bij stap 1 zichtbaar was.
6. Herstel zodra er internet is direct de zakelijke VPN-verbinding zodat bedrijfsverkeer versleuteld over het openbare netwerk loopt.

```cmd safe
ipconfig /all
ipconfig /flushdns
```

Controleer in de uitvoer van `ipconfig /all` onder de draadloze adapter of `DHCP ingeschakeld` op `Ja` staat en of er een geldig IPv4-adres (geen `169.254.x.x`) en een `Standaardgateway` zijn toegewezen.

## Voorbeeld

```text output
Melding: M2612-0304 - Geen internet op hotel-Wi-Fi tijdens klantbezoek
Gebruiker: A. Vermeer (Consultancy)

Diagnose:
- Verbonden met SSID "Hotel-Guest", status: "Geen internet, open".
- ipconfig toont IPv4 172.16.42.88, gateway 172.16.42.1, DNS 172.16.42.1.
- Gebruiker opende alleen https://portal.office.com (HSTS blokkeert omleiding).

Oplossing:
- VPN tijdelijk gepauzeerd en http://www.msftconnecttest.com/redirect geopend in InPrivate-venster.
- Inlogpagina van het hotel verscheen direct; gebruiker heeft voorwaarden geaccepteerd.
- Daarna zakelijke VPN gestart en Teams + Outlook getest: verbinding stabiel.
```

## Veelvoorkomende fouten

- De gebruiker laten doorklikken bij een HTTPS-certificaatwaarschuwing (*Geavanceerd > Toch doorgaan*); dit is onveilig en werkt bij HSTS-domeinen bovendien niet.
- Vergeten dat DNS-over-HTTPS (Beveiligde DNS) in Edge of Chrome de lokale DNS-omleiding van het hotel omzeilt.
- De gebruiker zonder zakelijke VPN laten doorwerken nadat het openbare netwerk eenmaal werkt.
- Lang zoeken op de laptop terwijl het openbare netwerk zelf een storing heeft; test dit altijd kort met de mobiele telefoon of schakel over op de zakelijke hotspot.

## Controle achteraf

- Test samen met de gebruiker of zowel een externe website als de zakelijke VPN en Microsoft 365 weer bereikbaar zijn.
- Wijs de gebruiker erop dat openbare Wi-Fi-netwerken onbeveiligd zijn en dat de zakelijke VPN altijd ingeschakeld moet zijn bij werkverkeer.
- Leg in het ticket vast dat het om een captive portal-omleiding ging en sluit de melding na bevestiging door de gebruiker.

---
id: sd-net-wifi-vergeet-netwerk-profiel-herstellen
title: Beschadigd Wi-Fi-profiel verwijderen en opnieuw verbinden bij herhaalde wachtwoordvraag
category: servicedesk
subcategory: Netwerkstoringen
description: Herstel verbindingsproblemen en herhaalde wachtwoordvragen door een verouderd of beschadigd Wi-Fi-profiel in Windows volledig te verwijderen en opnieuw aan te maken.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Wi-Fi, Windows 11, Netsh, WPA2/WPA3]
tags: [wifi, profiel vergeten, wachtwoordvraag, netsh wlan, verbindingsprobleem, SSID, WPA3, draadloos netwerk, windows 11, herstel]
wp: [B1-K1-W1, B1-K1-W2]
related: [wifi-problemen-diagnosepad, servicedesk-wifi-geen-internet-wel-verbonden-diagnosepad, sd-net-netwerkadapter-resetten-windows, sd-net-captive-portal-hotel-trein-opent-niet]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een thuisrouter is vervangen, het Wi-Fi-wachtwoord is gewijzigd of het beveiligingstype is aangepast (bijvoorbeeld van WPA2 naar WPA3), blijft Windows soms een oud opgeslagen profiel proberen. De gebruiker krijgt dan steeds de melding dat verbinding maken niet lukt of wordt herhaaldelijk om het wachtwoord gevraagd. Door het Wi-Fi-profiel te vergeten en schoon opnieuw aan te maken los je dit snel op.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding `Kan geen verbinding maken met dit netwerk` zonder wachtwoordvraag | Opgeslagen wachtwoord of encryptietype (WPA2/WPA3) komt niet meer overeen | Verwijder het opgeslagen profiel en verbind opnieuw |
| Herhaalde vraag om gebruikersnaam/wachtwoord op zakelijk Wi-Fi (802.1X) | Verouderd wachtwoord in gecachte inloggegevens na wachtwoordwissel | Vergeet het netwerk of laat gebruikerscertificaat/inloggegevens vernieuwen |
| Verbinding werkt op telefoon maar niet op laptop | Lokaal corrupt WLAN-profiel op Windows | Controleer en verwijder het profiel via Instellingen of `netsh wlan` |
| Profiel komt direct terug na verwijderen | Profiel wordt uitgerold via Intune of Group Policy (GPO) | Verwijder niet handmatig, maar escaleer of ververs beleid (`gpupdate` / Intune-sync) |

## Stappenplan

1. Vraag eerst of het gaat om een thuisnetwerk of een centraal beheerd bedrijfsnetwerk (zoals Eduroam of zakelijke 802.1X Wi-Fi). Een door Intune of GPO beheerd profiel kan een gebruiker meestal niet blijvend verwijderen.
2. Open op Windows 11 **Instellingen > Netwerk en internet > Wi-Fi > Bekende netwerken beheren**.
3. Zoek de naam (SSID) van het problematische netwerk en klik op **Vergeten**.
4. Als het netwerk niet verdwijnt of fouten blijft geven, bekijk en verwijder het profiel dan via een opdrachtprompt.

```cmd safe
netsh wlan show profiles
netsh wlan delete profile name="NAAM-VAN-WIFI"
```

5. Schakel Wi-Fi kort uit en weer in (of start de laptop opnieuw op als de adapter blijft hangen).
6. Selecteer het netwerk opnieuw in de lijst met beschikbare netwerken, vink indien gewenst **Automatisch verbinding maken** aan en voer het juiste wachtwoord zorgvuldig in (let op hoofdletters en Caps Lock).

## Voorbeeld

```text output
C:\Users\jdevries> netsh wlan show profiles

Profielen op interface Wi-Fi:

Groepsbeleidsprofielen (alleen-lezen)
-------------------------------------
    Corp-WiFi-Secure

Gebruikersprofielen
-------------------
    Alle gebruikersprofielen : Ziggo849210
    Alle gebruikersprofielen : Hotel-Guest

C:\Users\jdevries> netsh wlan delete profile name="Ziggo849210"
Profiel "Ziggo849210" is verwijderd uit interface "Wi-Fi".
```

In dit voorbeeld zie je direct het verschil: `Corp-WiFi-Secure` is een alleen-lezen groepsbeleidsprofiel, terwijl `Ziggo849210` een normaal gebruikersprofiel is dat veilig verwijderd en opnieuw gekoppeld kan worden.

## Veelvoorkomende fouten

- Het vergeten van een bedrijfs-Wi-Fi-profiel dat via GPO of Intune is gepusht, waardoor de fout direct terugkeert zonder de echte oorzaak (zoals een verlopen certificaat of gewijzigd AD-wachtwoord) aan te pakken.
- Niet controleren of de toetsenbordindeling (VS-Internationaal vs. Nederlands) verkeerde speciale tekens typt bij het invoeren van het Wi-Fi-wachtwoord.
- Het profiel verwijderen terwijl de gebruiker op afstand via datzelfde Wi-Fi-netwerk is overgenomen (TeamViewer/Quick Assist): de sessie verbreekt direct! Zorg altijd eerst voor telefonisch contact zodat de gebruiker de herverbinding zelf kan afronden.

## Controle achteraf

- Laat de gebruiker een website openen en controleren of de status op `Verbonden, beveiligd` staat.
- Laat de laptop kort in slaapstand gaan of Wi-Fi opnieuw verbinden om te testen of het nieuwe profiel automatisch herverbindt.
- Noteer in het ticket welk profiel is vernieuwd en of het om een privé- of bedrijfsnetwerk ging.

---
id: sd-net-ethernet-kabel-geen-link-poort-testen
title: Vaste netwerkkabel werkt niet op flexwerkplek: linklampje, patchpunt en adapter testen
category: servicedesk
subcategory: Netwerkstoringen
description: Stel systematisch vast of een niet-werkende bekabelde verbinding op een flexwerkplek wordt veroorzaakt door de kabel, het dockingstation, de wandcontactdoos of de netwerkpoort.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Ethernet, Dockingstation, USB-C, Windows 11]
tags: [ethernet, netwerkkabel, flexwerkplek, dockingstation, linklampje, patchpunt, netwerkadapter, 169.254, kantoor, hardware]
wp: [B1-K1-W1, B1-K1-W2]
related: [dhcp-probleem-169-254-diagnosepad, geen-internet-diagnosepad, sd-net-netwerkadapter-resetten-windows, servicedesk-thuis-wifi-vs-bedrijfsstoring-onderscheiden]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op kantoor en flexwerkplekken melden gebruikers regelmatig dat de vaste netwerkkabel niet werkt, terwijl Wi-Fi wel beschikbaar is. Met een gestructureerde fysieke en logische controle (laag 1 en laag 2) sluit je binnen vijf minuten uit of het probleem in de laptop, het USB-C-dockingstation, de patchkabel of het wandpunt zit.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Geen linklampje op dock of laptop, adapterstatus `Disconnected` | Losse kabel, defecte patchkabel of ongepatchte wandcontactdoos | Klik kabel stevig vast en test met een bekende werkende kabel of ander wandpunt |
| Adapter ontbreekt volledig in Windows | USB-C-dockingstation vastgelopen of niet goed aangesloten op Thunderbolt/USB-C-poort | Ontkoppel dock volledig, haal 15 seconden de stroom van het dock en sluit opnieuw aan |
| Linklampje brandt maar IP begint met `169.254.x.x` | Poort zit in verkeerd VLAN, 802.1X-authenticatie faalt of DHCP reageert niet | Test andere laptop op hetzelfde punt en noteer het poortnummer voor 2e lijn |
| Melding `Niet-geïdentificeerd netwerk` | Switchpoort blokkeert onbekend MAC-adres (port security) of dock-MAC is geblokkeerd | Controleer of een ander dock wel werkt en schakel netwerkbeheer in |

## Stappenplan

1. Controleer fysiek of de RJ45-stekker met een duidelijke klik vastzit in zowel het dockingstation (of de laptop) als de wandcontactdoos.
2. Kijk naar het linklampje bij de netwerkpoort: een groen of oranje lampje geeft fysieke verbinding (link) met de switch aan. Geen lampje wijst meestal op een kabel-, dock- of patchprobleem.
3. Controleer in PowerShell de status en linksnelheid van de bekabelde netwerkadapter.

```powershell safe
Get-NetAdapter | Select-Object Name, InterfaceDescription, Status, LinkSpeed, MacAddress
```

4. Voer een uitsluitingstest uit (kruistest):
   - Test de kabel op een ander bureau of op een tweede poort van dezelfde wandcontactdoos (noteer het poortlabel, bijv. `B2-041`).
   - Sluit indien mogelijk een andere laptop aan op hetzelfde dockingstation om te zien of het probleem meeverhuist.
5. Herstart het USB-C-dockingstation door de stroomadapter 15 seconden los te koppelen als de USB-ethernetadapter in Windows helemaal niet zichtbaar is.
6. Verwijder bij een `169.254.x.x`-adres (APIPA) de lease en vraag een nieuw IP-adres aan met `ipconfig /release` gevolgd door `ipconfig /renew`.

## Voorbeeld

```text output
PS C:\Users\mklaver> Get-NetAdapter | Select-Object Name, InterfaceDescription, Status, LinkSpeed, MacAddress

Name       InterfaceDescription                    Status       LinkSpeed MacAddress
----       --------------------                    ------       --------- ----------
Ethernet 2 Realtek USB GbE Family Controller       Disconnected 0 bps     00-E0-4C-68-12-A4
Wi-Fi      Intel(R) Wi-Fi 6E AX211 160MHz          Up           866 Mbps  A4-5E-60-91-3B-10

Ticketnotitie (M2612-0311):
- Flexwerkplek 3.14, wandpunt 3B-112 getest: geen linklampje, status Disconnected.
- Zelfde laptop en dock op wandpunt 3B-113 direct "Up / 1 Gbps".
- Gebruiker werkt tijdelijk op werkplek 3.15; melding doorgezet naar Netwerkbeheer om patchpunt 3B-112 in patchkast te controleren.
```

## Veelvoorkomende fouten

- Direct netwerkdrivers herinstalleren terwijl de wandcontactdoos in de patchkast niet is doorgepatcht.
- Vergeten het exacte poortnummer (stickercode op de muur of vloerdoos) te noteren voordat het ticket naar de 2e lijn wordt doorgestuurd.
- Een USB-C-dockingstation aansluiten op een USB-C-poort van de laptop die alleen data of opladen ondersteunt, of het dock niet stroomloos maken bij een vastgelopen USB-chip.
- Niet controleren of Wi-Fi nog actief is tijdens de test, waardoor het lijkt alsof de kabel werkt terwijl verkeer via Wi-Fi loopt.

## Escalatie en afronding

- Werkt een andere laptop op dezelfde poort ook niet, noteer dan gebouw, verdieping, werkpleknummer, het exacte patchpuntnummer en de uitkomst van de kruistest en zet het ticket door naar Netwerkbeheer.
- Geef de gebruiker direct een werkend alternatief (ander bureau of zakelijke Wi-Fi) zodat de werkdag niet stilvalt.

---
id: sd-net-vpn-traag-thuiswerk-mtu-wifi
title: Trage VPN-verbinding vanuit huis diagnosticeren: 2,4 vs 5 GHz Wi-Fi, snelheidstest en kabel
category: servicedesk
subcategory: Netwerkstoringen
description: Achterhaal systematisch of een trage thuiswerkverbinding met VPN wordt veroorzaakt door de thuis-Wi-Fi, de internetprovider of de bedrijfs-VPN.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [VPN, Wi-Fi, PowerShell, Thuiswerkplek]
tags: [vpn, traag, thuiswerken, wifi, 2.4 ghz, 5 ghz, snelheidstest, latency, packet loss, netwerkdiagnose]
wp: [B1-K1-W1, B1-K1-W2]
related: [vpn-problemen-diagnosepad, servicedesk-thuis-wifi-vs-bedrijfsstoring-onderscheiden, sd-net-ipv6-thuisrouter-vpn-conflict, sd-net-vpn-mfa-verloopt-verbinding-verbreekt]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Thuiswerkers melden vaak dat "de VPN ontzettend traag is", bijvoorbeeld bij het openen van grote bestanden, Remote Desktop of Teams-vergaderingen. In de praktijk ligt de oorzaak vaak in de draadloze thuisverbinding (zoals een zwak 2,4 GHz-signaal op zolder) in plaats van de VPN-gateway. Met een vergelijkende meting met en zonder VPN spoor je de echte bottleneck snel op.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Ook zonder VPN is de verbinding traag of wisselvallig | Zwak Wi-Fi-signaal (2,4 GHz, grote afstand tot router) of drukte op thuisnetwerk | Laat gebruiker dichter bij router of tijdelijk met netwerkkabel testen |
| Zonder VPN snel, met VPN extreem traag | Overbelaste VPN-gateway, verkeerde VPN-regio of pakketfragmentatie (MTU) | Test andere VPN-gateway/profiel en controleer latency naar bedrijfsserver |
| Alleen Teams/video hapert, bestanden laden wel snel | Tunneling van al het verkeer (full tunnel) of Wi-Fi packet loss | Meet packet loss met ping en controleer of split-tunneling geldt voor Microsoft 365 |
| Verbinding zakt in op vaste tijdstippen | Andere gezinsleden streamen/downloaden of cloud-backup verzadigt de uploadsnelheid | Controleer uploadsnelheid (vooral bij ADSL/kabel) en pauzeer zware uploads |

## Stappenplan

1. Controleer eerst de Wi-Fi-signaalsterkte, frequentieband (2,4 GHz vs. 5 GHz) en linksnelheid op de Windows-laptop.

```cmd safe
netsh wlan show interfaces
```

2. Let in de uitvoer op `Radiotype` (bijv. 802.11n op 2,4 GHz vs. 802.11ac/ax op 5 GHz), `Signaal` (onder 60% geeft vaak merkbare vertraging) en `Ontvangstsnelheid` / `Verzendsnelheid`.
3. Doe een korte vergelijkende meting:
   - Meet de downloadsnelheid, uploadsnelheid en ping **zonder** VPN (bijvoorbeeld via een bekende speedtest).
   - Schakel daarna de VPN in en herhaal dezelfde meting (of meet de reactietijd naar een interne server).
4. Laat de gebruiker voor een eerlijke test tijdelijk een vaste netwerkkabel rechtstreeks op het thuismodem aansluiten (of naast de router testen op 5 GHz Wi-Fi).
5. Controleer met een korte ping-test of er pakketverlies (*packet loss*) of sterk schommelende reactietijden (*jitter*) optreden.

```powershell safe
Test-Connection -ComputerName 1.1.1.1 -Count 10
```

6. Is het probleem alleen aanwezig met een actieve VPN terwijl de bekabelde verbinding zonder VPN ruim voldoende en stabiel is, controleer dan of meerdere collega's dezelfde klacht hebben (mogelijke VPN-capaciteitsstoring) en zet de meetresultaten door naar de 2e lijn.

## Voorbeeld

```text output
Melding: M2612-0318 - VPN erg traag, Remote Desktop bevriest steeds
Gebruiker: R. Peeters (Thuiswerkplek, zolder)

Meting 1 (Wi-Fi op zolder):
- netsh wlan show interfaces: 2,4 GHz (802.11n), Kanaal 6, Signaal 42%, Linksnelheid 54 Mbps.
- Zonder VPN: 14 Mbps down / 4 Mbps up, ping 68 ms met 12% packet loss.

Meting 2 (Bekabeld bij router beneden):
- Zonder VPN: 240 Mbps down / 35 Mbps up, ping 11 ms, 0% packet loss.
- Met VPN: 110 Mbps down / 30 Mbps up, ping 24 ms, Remote Desktop werkt vloeiend.

Conclusie:
- Oorzaak is zwak 2,4 GHz Wi-Fi-signaal op zolder, niet de bedrijfs-VPN.
- Gebruiker geadviseerd om bekabeld of via een goed geplaatste mesh-node / powerline te werken.
```

## Veelvoorkomende fouten

- Alleen naar de downloadsnelheid kijken en de uploadsnelheid vergeten; bij VPN, Teams en Remote Desktop zorgt een lage of volgelopen uploadsnelheid direct voor haperingen.
- De gebruiker direct doorverwijzen naar de internetprovider zonder eerst een bekabelde test naast het modem te doen.
- Bij iedereen standaard de MTU-waarde in het Windows-register aanpassen zonder dat er bewijs is van pakketfragmentatie; laat MTU-wijzigingen voor een bedrijfs-VPN altijd aan netwerkbeheer over.

## Escalatie en afronding

- Als de verbinding bekabeld zonder VPN prima is maar met VPN structureel traag blijft, escaleer naar Netwerkbeheer met de exacte meetwaarden (zonder VPN vs. met VPN), tijdstippen, gebruikte VPN-gateway en naam van de internetprovider.
- Leg bij een thuisnetwerkoorzaak helder uit wat de gebruiker zelf kan verbeteren (5 GHz, bekabeld werken of Wi-Fi-versterker) en sluit het ticket netjes af.

---
id: sd-net-vpn-mfa-verloopt-verbinding-verbreekt
title: VPN-verbinding verbreekt elk uur of na slaapstand: sessieduur en herauthenticatie uitleggen
category: servicedesk
subcategory: Netwerkstoringen
description: Onderscheid normaal beveiligingsgedrag (sessielimiet, MFA-herauthenticatie en slaapstand) van een echte VPN-storing en help de gebruiker soepel herverbinden.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [VPN, MFA, Microsoft Entra ID, Windows 11]
tags: [vpn, verbinding verbreekt, slaapstand, mfa, sessieduur, herauthenticatie, timeout, energiebeheer, thuiswerken, uitleg]
wp: [B1-K1-W1, B1-K1-W3]
related: [vpn-problemen-diagnosepad, servicedesk-vpn-always-on-certificaat-diagnosepad, sd-net-vpn-traag-thuiswerk-mtu-wifi, sd-net-hotspot-telefoon-tethering-noodoplossing]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers melden regelmatig als storing dat hun VPN-verbinding "zomaar wegvalt" na de lunchpauze, na het dichtklappen van de laptop of exact na een vast aantal uren. Vaak werkt het beveiligingsbeleid precies zoals bedoeld (idle timeout, maximale sessieduur of herauthenticatie via MFA). Dit artikel helpt je om het verschil met een echte storing te herkennen en het helder uit te leggen.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| VPN valt weg na dichtklappen laptop of korte pauze | Laptop gaat in slaapstand of Modern Standby waardoor de netwerktunnel vervalt | Leg uit dat handmatig of automatisch herverbinden na slaapstand normaal is |
| VPN verbreekt exact na bijv. 8 of 12 uur en vraagt opnieuw om MFA | Ingestelde maximale sessieduur (*session lifetime*) vanuit beveiligingsbeleid | Bevestig het beleid aan de gebruiker; dit is geen storing |
| VPN valt willekeurig elke 5 tot 15 minuten weg tijdens actief werk | Onstabiele thuis-Wi-Fi, korte router-drops of Wi-Fi-energiebesparing | Controleer netwerkstabiliteit en slaap-/energiebeheer van Wi-Fi |
| Herverbinden blijft foutmelding geven over verlopen token | Gecachte aanmeldsessie in VPN-client of MFA-prompt gemist op telefoon | Sluit VPN-client volledig af, start opnieuw en keur MFA-melding direct goed |

## Stappenplan

1. Vraag gericht naar het **patroon** van de onderbrekingen: gebeurt het op een vast interval (bijv. elke 4 of 8 uur), alleen na inactiviteit/slaapstand, of volkomen willekeurig midden in een gesprek?
2. Controleer bij willekeurige uitval het Windows-gebeurtenislogboek of de netwerkstatus om te zien of de onderliggende Wi-Fi- of internetverbinding eerst wegviel.

```powershell safe
Get-WinEvent -LogName System -MaxEvents 15 | Where-Object { $_.ProviderName -match "Tcpip|Netwtw|e1dexpress|RasClient" } | Select-Object TimeCreated, ProviderName, Id, Message
```

3. Controleer bij uitval na korte inactiviteit de slaapstandinstellingen van Windows via **Instellingen > Systeem > Aan/uit en accu > Scherm en slaapstand**.
4. Leg de gebruiker in begrijpelijke taal uit waarom VPN-sessies begrensd zijn:
   - Een **idle timeout** verbreekt de tunnel als er langere tijd geen activiteit is, om onbeheerde verbindingen te beschermen.
   - Een **maximale sessieduur** met MFA-verificatie zorgt ervoor dat een gestolen laptop of sessie niet oneindig toegang houdt tot het bedrijfsnetwerk.
5. Adviseer de gebruiker om grote bestanden eerst op te slaan voordat de laptop wordt dichtgeklapt en om na pauze eerst kort te controleren of de VPN weer op `Verbonden` staat.

## Voorbeeld

```text output
Melding: M2612-0325 - VPN verbreekt steeds na ongeveer 8 uur en na de lunch
Gebruiker: L. Bos (HR)

Analyse:
- Gebruiker start om 08:00; rond 16:00 vraagt VPN opnieuw om Microsoft Authenticator-goedkeuring.
- Daarnaast klapt gebruiker om 12:30 de laptop dicht tijdens de lunch, waarna VPN op "Verbroken" staat.
- Geen uitval tijdens actief werk; thuisverbinding stabiel.

Terugkoppeling aan gebruiker:
- Uitgelegd dat de maximale VPN-sessieduur 8 uur bedraagt volgens informatiebeveiligingsbeleid en dat slaapstand de VPN-tunnel standaard beëindigt.
- Geen technische storing aanwezig; gebruiker weet nu dat opnieuw aanmelden na slaapstand verwacht gedrag is.
```

## Veelvoorkomende fouten

- Een bewuste beveiligingsinstelling (zoals MFA-sessielimiet) ten onrechte als storing doorzetten naar de 2e lijn of beloven dat de timeout wordt uitgezet.
- Zonder doorvragen aannemen dat het "vast de slaapstand is", terwijl de gebruiker eigenlijk last heeft van een defecte thuisrouter die elke 10 minuten herstart.
- Vergeten te vragen of de MFA-melding op de telefoon wel binnenkomt (bijvoorbeeld wanneer de telefoon op Niet storen staat of geen bereik heeft).

## Controle achteraf

- Controleer of de gebruiker na het opnieuw verbinden direct weer bij netwerkschijven en interne applicaties kan.
- Alleen als de VPN tijdens actief gebruik en op een stabiele bekabelde verbinding binnen korte tijd blijft verbreken, verzamel je de tijdstippen en de VPN-clientlogs voor escalatie naar de 2e lijn.

---
id: sd-net-hotspot-telefoon-tethering-noodoplossing
title: Tijdelijk werken via zakelijke telefoon-hotspot (4G/5G) bij thuisstoring
category: servicedesk
subcategory: Netwerkstoringen
description: Begeleid gebruikers bij het veilig opzetten van een mobiele hotspot via iOS of Android als noodoplossing bij een thuisinternetstoring, inclusief databeheer.
kind: procedure
platform: Windows 10/11 / iOS / Android
difficulty: beginner
tech: [4G/5G Hotspot, iOS, Android, Windows 11]
tags: [hotspot, tethering, 4G, 5G, noodoplossing, thuisstoring, dataverbruik, verbinding met datalimiet, iPhone, Android]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-thuis-wifi-vs-bedrijfsstoring-onderscheiden, geen-internet-diagnosepad, sd-net-captive-portal-hotel-trein-opent-niet, sd-net-vpn-traag-thuiswerk-mtu-wifi]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer de thuisinternetverbinding van een medewerker door een providerstoring of kapot modem uitvalt, is een mobiele hotspot via de zakelijke smartphone (4G/5G) de snelste noodoplossing om toch door te kunnen werken. Met dit stappenplan help je de gebruiker veilig verbinden en voorkom je dat Windows-updates of OneDrive ongemerkt de hele databundel verbruiken.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Laptop ziet de iPhone-hotspot niet in de Wi-Fi-lijst | Scherm `Persoonlijke hotspot` op iPhone is gesloten of `Maximaliseer compatibiliteit` staat uit | Open op iPhone het menu `Persoonlijke hotspot` en zet `Maximaliseer compatibiliteit` aan |
| Databundel schiet binnen een uur omhoog | Windows downloadt updates of synchroniseert OneDrive/SharePoint op de achtergrond | Stel de hotspot in Windows in als **Verbinding met datalimiet** (*Metered connection*) |
| Hotspot verbreekt steeds na paar minuten | Telefoon vergrendelt of batterijbesparing schakelt Wi-Fi-hotspot uit | Sluit de telefoon via USB-kabel aan (USB-tethering) en laad tegelijk op |
| Teams-video en VPN haperen via hotspot | Zwak 4G/5G-bereik binnenshuis | Plaats telefoon bij een raam en schakel camera in Teams tijdelijk uit |

## Stappenplan

1. **Hotspot aanzetten op de telefoon**:
   - **iOS (iPhone)**: Ga naar **Instellingen > Persoonlijke hotspot**, schakel **Anderen mogen verbinden** in en controleer het wachtwoord. Zet bij oudere laptops **Maximaliseer compatibiliteit** aan.
   - **Android**: Ga naar **Instellingen > Netwerk en internet > Hotspot en tethering > Wi-Fi-hotspot**, schakel de hotspot in en controleer naam en WPA2/WPA3-wachtwoord.
2. **Verbinden vanaf de Windows-laptop**: Kies de naam van de telefoon in de Wi-Fi-lijst en voer het hotspot-wachtwoord in. (Alternatief: sluit de telefoon via USB aan voor stabielere USB-tethering en direct opladen.)
3. **Verbinding met datalimiet inschakelen in Windows 11** (zeer belangrijk tegen hoog dataverbruik):
   - Open **Instellingen > Netwerk en internet > Wi-Fi > [Naam van de hotspot]**.
   - Zet de schakelaar **Verbinding met datalimiet** op **Aan**.
4. Controleer of de status en het profiel actief zijn en start daarna de zakelijke VPN indien vereist voor bedrijfsapplicaties.

```powershell safe
Get-NetConnectionProfile | Select-Object Name, InterfaceAlias, NetworkCategory, IPv4Connectivity
```

5. Geef de gebruiker praktische tips voor zuinig dataverbruik: zet in Microsoft Teams de eigen camera uit waar mogelijk, vermijd het downloaden van grote videobestanden en pauzeer tijdelijk grote OneDrive-synchronisaties.

## Voorbeeld

```text output
Melding: M2612-0332 - Thuisinternet KPN ligt eruit, gebruiker heeft om 10:00 klantpresentatie
Gebruiker: D. Kok (Sales)

Uitgevoerde acties:
- Bevestigd dat KPN-modem geen glasvezelsignaal heeft (buiten bereik IT-servicedesk).
- Samen met gebruiker Persoonlijke hotspot op zakelijke iPhone geactiveerd.
- Laptop verbonden via Wi-Fi-hotspot en in Windows 11 ingesteld als "Verbinding met datalimiet".
- Zakelijke VPN en Teams-audio getest: verbinding stabiel (45 Mbps down / 12 Mbps up).
- Gebruiker geadviseerd telefoon aan de oplader bij het raam te leggen en hotspot na afloop weer uit te schakelen.
```

## Veelvoorkomende fouten

- Vergeten **Verbinding met datalimiet** in te schakelen in Windows, waardoor een cumulatieve Windows-update direct 1 tot 3 GB van de mobiele bundel opslokt.
- Een eenvoudig of leeg hotspot-wachtwoord gebruiken, waardoor omstanders of buren kunnen meeliften.
- De hotspot aan laten staan nadat het thuisinternet weer werkt, waardoor de laptop dagenlang ongemerkt via 4G/5G blijft werken.
- Werken via de privételefoon zonder overleg over datakosten als er een zakelijke telefoon beschikbaar is.

## Controle achteraf

- Test kort een website, e-mail en (indien nodig) de zakelijke VPN.
- Herinner de gebruiker eraan om de hotspot weer uit te schakelen zodra de vaste thuisverbinding door de provider is hersteld.
- Registreer het ticket als werkplekhulp / workaround bij externe providerstoring.

---
id: sd-net-proxy-pac-browser-geen-verbinding
title: Browser geeft 'Kan geen verbinding maken met proxyserver': Windows-proxyinstellingen controleren
category: servicedesk
subcategory: Netwerkstoringen
description: Los proxyfoutmeldingen in Edge en Chrome op door foutieve handmatige proxyservers, vastgelopen PAC-scripts en WinHTTP-instellingen in Windows te controleren.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Proxy, PAC-script, Windows 11, Edge / Chrome]
tags: [proxy, proxyserver, PAC, wpad, ERR_PROXY_CONNECTION_FAILED, browser, internetopties, winhttp, netwerkinstellingen, thuiswerken]
wp: [B1-K1-W1, B1-K1-W2]
related: [geen-internet-diagnosepad, sd-net-dns-oude-website-cache-legen, sd-net-netwerkadapter-resetten-windows, vpn-problemen-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Microsoft Edge of Google Chrome meldt dat er geen verbinding kan worden gemaakt met de proxyserver (vaak met een foutmelding zoals `ERR_PROXY_CONNECTION_FAILED`), heeft de laptop meestal wel netwerkverbinding maar stuurt de browser al het webverkeer naar een onbereikbaar of oud proxyadres. Dit gebeurt vaak bij wisselen tussen kantoor, VPN en thuiswerken, of nadat een tijdelijk programma de handmatige proxy-instelling heeft gewijzigd.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Geen enkele website laadt, fout over proxyserver | Handmatige proxyserver staat onbedoeld aan op `127.0.0.1` of een oud kantooradres | Controleer en schakel handmatige proxy uit in Windows-instellingen (als dit niet door beleid vereist is) |
| Probleem treedt alleen thuis op zonder VPN | Verplicht bedrijfs-PAC-script is alleen bereikbaar via kantoornetwerk of VPN | Verbind eerst met de bedrijfs-VPN of controleer of beleid thuis zonder proxy moet werken |
| Alleen Firefox werkt niet, Edge en Chrome wel | Firefox gebruikt een eigen aparte proxy-instelling in plaats van Windows-systeemproxy | Zet Firefox op `Proxy-instellingen van systeem gebruiken` |
| Browsers werken wel, maar Office/PowerShell/updates falen | WinHTTP-proxy wijkt af van de gebruikersproxy | Controleer WinHTTP-proxy met `netsh winhttp show proxy` |

## Stappenplan

1. Open op Windows 10/11 **Instellingen > Netwerk en internet > Proxy**.
2. Controleer eerst of bovenaan staat: *Sommige van deze instellingen worden beheerd door uw organisatie*. Als dat zo is, wijzig het beleid niet zelf, maar controleer eerst of de zakelijke VPN actief moet zijn.
3. Controleer de drie onderdelen:
   - **Instellingen automatisch detecteren** (WPAD): staat standaard meestal op **Aan**.
   - **Installatiescript gebruiken** (PAC-bestand): controleer of het scriptadres hoort bij de organisatie en bereikbaar is.
   - **Handmatige proxy-instelling**: controleer of dit onbedoeld op **Aan** staat (bijvoorbeeld met `127.0.0.1:8080` of een verouderd intern proxyadres). Schakel dit uit als de organisatie geen handmatige proxy gebruikt.
4. Controleer de actieve proxy-instellingen voor zowel de huidige gebruiker als WinHTTP via PowerShell en CMD.

```powershell safe
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" | Select-Object ProxyEnable, ProxyServer, AutoConfigURL
```

```cmd safe
netsh winhttp show proxy
```

5. Sluit alle browservensters volledig (controleer via Taakbeheer of er geen achtergrondproces openstaat) en open de browser opnieuw om te testen.

## Voorbeeld

```text output
PS C:\Users\sverhoeven> Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" | Select-Object ProxyEnable, ProxyServer, AutoConfigURL

ProxyEnable ProxyServer      AutoConfigURL
----------- -----------      -------------
          1 127.0.0.1:8888

C:\Users\sverhoeven> netsh winhttp show proxy

Huidige WinHTTP-proxy-instellingen:

    Directe toegang (geen proxyserver).

Actie in ticket M2612-0340:
- Handmatige proxy (127.0.0.1:8888, achtergebleven na testtool) uitgeschakeld via Windows Instellingen > Proxy.
- Edge en Chrome direct getest: alle websites en Microsoft 365 laden weer normaal.
```

## Veelvoorkomende fouten

- Een centraal door Intune of Group Policy afgedwongen bedrijfsproxy (of Zscaler/cloudproxy) proberen uit te schakelen zonder te checken of de beveiligingsclient simpelweg herstart of opnieuw aangemeld moet worden.
- Alleen de browser testen en niet controleren of Microsoft 365-apps (Teams, Outlook) of WinHTTP ook geraakt worden.
- Vergeten te controleren op vreemde browserextensies (zoals gratis VPN-extensies) die de browserproxy kapen.

## Escalatie en afronding

- Test samen met de gebruiker zowel een externe website als een interne webapplicatie.
- Als de proxy-instelling na het uitschakelen vanzelf terugspringt op een verdacht lokaal adres (`127.0.0.1` of onbekend extern IP), escaleer direct naar Security/2e lijn vanwege mogelijke malware of ongewenste software.
- Noteer in het ticket welke proxy-instelling actief was en wat is aangepast.

---
id: sd-net-dns-oude-website-cache-legen
title: Gebruiker ziet oude versie van website of verhuisde applicatie: browser- en DNS-cache legen
category: servicedesk
subcategory: Netwerkstoringen
description: Los verouderde weergave of foutieve doorverwijzing van een verhuisde website of webapplicatie op door gericht de browsercache en Windows DNS-cache te legen.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [DNS, Browser, Edge / Chrome, Windows 11]
tags: [dns, dns-cache, flushdns, browsercache, oude website, migratie, Resolve-DnsName, cookies, verversen, webapplicatie]
wp: [B1-K1-W1, B1-K1-W2]
related: [dns-werkt-niet-diagnosepad, sd-net-proxy-pac-browser-geen-verbinding, sd-net-ipv6-thuisrouter-vpn-conflict, sd-net-captive-portal-hotel-trein-opent-niet]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een website-update, servermigratie of DNS-wijziging zien sommige gebruikers nog steeds de oude versie van een portaal, of krijgen zij een foutmelding omdat hun computer nog naar het oude IP-adres verwijst. Door eerst een snelle incognitotest te doen en daarna gericht de DNS- en browsercache te legen, voorkom je onnodig werk en weet je direct of het probleem lokaal of in DNS zit.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Pagina werkt wel goed in InPrivate/Incognito-venster | Verouderde browsercache, cookies of opgeslagen sitegegevens | Wis cache en cookies specifiek voor die website (of volledig) |
| Ook in InPrivate komt de gebruiker op de oude server uit | Windows DNS-cache (of thuisrouter) bewaart nog het oude IP-adres | Leeg de Windows DNS-cache met `ipconfig /flushdns` en test opnieuw |
| `Resolve-DnsName` geeft nog steeds het oude IP-adres na flushen | DNS-wijziging is nog niet verlopen (TTL) bij de gebruikte DNS-server / ISP | Vergelijk uitkomst met een andere DNS-server (bijv. bedrijfs-DNS via VPN) |
| Alleen een specifieke knop of layout klopt niet | Browser laadt oud CSS/JavaScript-bestand uit cache | Voer een harde refresh uit met `Ctrl + F5` (of `Ctrl + Shift + R`) |

## Stappenplan

1. Test de betreffende URL eerst in een **InPrivate-venster** (Edge: `Ctrl + Shift + N`) of **Incognitovenster** (Chrome). Werkt de nieuwe versie daar wel, dan ligt de oorzaak in de browsercache of cookies.
2. Probeer op de normale pagina eerst een **harde herlaadactie** met `Ctrl + F5`.
3. Leeg als dat niet helpt de cache en cookies voor de specifieke site (in Edge/Chrome via het slotje/site-instellingen links naast de URL, of via `Ctrl + Shift + Delete` -> vink *Afbeeldingen en bestanden in de cache* en *Cookies* aan; laat *Wachtwoorden* uitgevinkt!).
4. Leeg de lokale DNS-cache van Windows en controleer direct naar welk IP-adres het domein nu verwijst.

```cmd safe
ipconfig /flushdns
```

```powershell safe
Resolve-DnsName intranet.voorbeeld.nl
```

5. Vergelijk het gevonden IP-adres met het verwachte nieuwe IP-adres (of vraag dit na bij de wijzigingsmelding). Komt thuis nog steeds het oude IP-adres terug terwijl het via VPN of mobiele hotspot wel het nieuwe adres geeft, dan houdt de thuisrouter of internetprovider de DNS-record nog vast tot de TTL verstrijkt.

## Voorbeeld

```text output
C:\Users\thuiswerker> ipconfig /flushdns

Windows IP-configuratie

De DNS-omzettingscache is leeggemaakt.

PS C:\Users\thuiswerker> Resolve-DnsName portaal.voorbeeld.nl

Name                     Type   TTL   Section    IPAddress
----                     ----   ---   -------    ---------
portaal.voorbeeld.nl     A      284   Answer     198.51.100.42

Ticketnotitie (M2612-0349):
- Na migratie van portaal.voorbeeld.nl zag gebruiker nog onderhoudspagina (oud IP 198.51.100.10).
- DNS-cache geleegd via ipconfig /flushdns en browsercache voor de site gewist.
- Resolve-DnsName toont nu het nieuwe IP 198.51.100.42; portaal laadt correct.
```

## Veelvoorkomende fouten

- Bij `Ctrl + Shift + Delete` per ongeluk **Wachtwoorden** en **Automatisch aanvullen** mee aanvinken, waardoor de gebruiker opgeslagen gegevens verliest.
- Vergeten dat Edge en Chrome ook een eigen interne DNS-cache hebben (`edge://net-internals/#dns` of browser volledig herstarten), naast de Windows DNS-cache.
- De gebruiker laten blijven herladen terwijl de nieuwe DNS-record door een hoge TTL bij de internetprovider simpelweg nog een uur nodig heeft om te verversen.

## Controle achteraf

- Laat de gebruiker de website in een normaal browservenster opnieuw openen en inloggen om te bevestigen dat de nieuwe versie zichtbaar is.
- Ziet de hele afdeling of elke externe gebruiker nog de oude versie, controleer dan via `Resolve-DnsName` tegen de bedrijfs-DNS of er een fout zit in de DNS-zone en escaleer naar Systeem-/Netwerkbeheer.

---
id: sd-net-ipv6-thuisrouter-vpn-conflict
title: Website of VPN hapert alleen op thuisnetwerk (Ziggo/KPN): IPv6- en DNS-diagnose
category: servicedesk
subcategory: Netwerkstoringen
description: Herken en diagnosticeer netwerk- en VPN-storingen die uitsluitend op bepaalde thuisnetwerken optreden door IPv6-routering, DS-Lite of provider-DNS.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [IPv6, DNS, VPN, PowerShell]
tags: [ipv6, thuisrouter, Ziggo, KPN, VPN, DNS, DS-Lite, thuiswerken, netwerkstoring, nslookup]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-thuis-wifi-vs-bedrijfsstoring-onderscheiden, vpn-problemen-diagnosepad, dns-werkt-niet-diagnosepad, sd-net-vpn-traag-thuiswerk-mtu-wifi]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms werkt een bedrijfsapplicatie, Microsoft 365 of de zakelijke VPN prima op kantoor en via een 4G/5G-hotspot, maar hapert of faalt de verbinding uitsluitend op het thuisnetwerk van de medewerker (bijvoorbeeld bij Ziggo, KPN of Odido). Een veelvoorkomende oorzaak is een conflict tussen IPv6 (of DS-Lite) op de thuisrouter en de bedrijfs-VPN of DNS-configuratie. Met dit diagnosepad verzamel je gericht bewijs zonder blindelings instellingen op de laptop te slopen.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| VPN verbindt niet of valt direct weg op thuisnetwerk, maar werkt wel op 4G-hotspot | Thuisrouter gebruikt DS-Lite / IPv6-tunneling of blokkeert VPN-poorten (UDP 4500/500) | Bevestig het verschil via hotspot-test en controleer IPv4/IPv6-adressen |
| Sommige websites laden heel traag en daarna ineens wel | Gebroken IPv6-pad op thuisrouter waardoor browser eerst op IPv6 wacht voor fallback naar IPv4 | Test met `Test-NetConnection` en controleer IPv6-connectiviteit |
| Interne bedrijfsnamen worden thuis niet gevonden | Thuisrouter pusht IPv6-DNS-servers van de provider die voorrang krijgen op VPN-DNS | Controleer actieve DNS-servers met `ipconfig /all` en `Resolve-DnsName` |
| Alleen één laptop thuis heeft last, andere apparaten werken wel | Lokaal netwerkprofiel of verouderde netwerkdriver op de laptop | Vergelijk met andere apparaten en controleer driver/netwerkprofiel |

## Stappenplan

1. **Uitsluitingstest met mobiele hotspot**: Laat de gebruiker 2 minuten testen via de zakelijke 4G/5G-hotspot. Werkt de VPN of website daar direct foutloos, dan weet je zeker dat de oorzaak in het thuisnetwerk of de interactie tussen thuisrouter en VPN zit.
2. Controleer de toegewezen IPv4-, IPv6- en DNS-adressen op de Windows-laptop terwijl deze met het thuisnetwerk (en indien mogelijk met VPN) is verbonden.

```powershell safe
Get-NetIPConfiguration | Select-Object InterfaceAlias, IPv4Address, IPv6Address, DNSServer
```

3. Test of een belangrijke bedrijfsserver of VPN-gateway bereikbaar is en via welk protocol (IPv4 of IPv6) de naam wordt omgezet.

```powershell safe
Resolve-DnsName vpn.voorbeeld.nl
Test-NetConnection -ComputerName vpn.voorbeeld.nl -Port 443
```

4. Laat de gebruiker bij een eenmalige hapering eerst de thuisrouter/modem een keer volledig herstarten (30 seconden stroomloos) — veel consumentenmodems herstellen daarmee een vastgelopen IPv6-prefix of DNS-forwarder.
5. Blijft het probleem reproduceerbaar aanwezig op alleen dit thuisnetwerk en wijst de diagnose op een IPv6-/DNS-conflict met de bedrijfs-VPN, schakel IPv6 **niet** zomaar blijvend uit op een beheerde bedrijfslaptop zonder toestemming (Microsoft raadt het uitschakelen van IPv6 op Windows af omdat onderdelen kunnen breken). Escaleer met de volledige meetgegevens naar de 2e lijn / Netwerkbeheer.

## Voorbeeld

```text output
Melding: M2612-0356 - Interne applicaties onbereikbaar op thuisnetwerk (Ziggo), wel via 5G-hotspot
Gebruiker: K. de Groot (Projectbeheer)

Diagnose:
- Test op 5G-hotspot: VPN + intranet werken direct.
- Test op thuis-Wi-Fi (Ziggo): VPN verbindt, maar interne hostnames geven time-out.
- Get-NetIPConfiguration toont naast VPN-DNS ook twee IPv6-DNS-servers van de thuisrouter met hogere prioriteit.
- Modem herstart: probleem blijft identiek.

Actie:
- Gebruiker werkt tijdelijk via zakelijke 5G-hotspot voor urgente vergadering.
- Ticket geëscaleerd naar Netwerkbeheer (2e lijn) met uitvoer van ipconfig /all en Get-NetIPConfiguration om VPN-DNS-binding / IPv6-routering in het VPN-profiel te controleren.
```

## Veelvoorkomende fouten

- Zomaar het vinkje `Internet Protocol Version 6 (TCP/IPv6)` permanent uitzetten op de bedrijfslaptop zonder overleg; dit kan onverwachte problemen geven met DirectAccess, Always-On VPN of Windows-componenten.
- De schuld direct bij de internetprovider leggen zonder te controleren of de bedrijfs-VPN-client zelf IPv6-DNS-verkeer laat lekken.
- Geen hotspot-test doen, waardoor het onduidelijk blijft of het probleem aan de laptop of aan het thuisnetwerk ligt.

## Escalatie en afronding

- Voeg bij escalatie naar de 2e lijn altijd toe: naam van de internetprovider, uitkomst van de hotspot-vergelijking, `ipconfig /all` (zowel met als zonder VPN) en de foutmelding of time-out bij `Test-NetConnection`.
- Bied de gebruiker indien nodig tijdelijk de zakelijke telefoon-hotspot of kantoorwerkplek als workaround aan.

---
id: sd-net-netwerkadapter-resetten-windows
title: Netwerkstack op Windows veilig resetten bij hardnekkige verbindingsproblemen
category: servicedesk
subcategory: Netwerkstoringen
description: Herstel hardnekkige netwerkstoringen in Windows 10 en 11 veilig door stapsgewijs de IP-lease, Winsock-catalogus en netwerkstack te resetten.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows 11, Netsh, Winsock, TCP/IP]
tags: [netwerk resetten, netsh, winsock, tcp ip, netwerkadapter, windows 11, ipconfig, verbindingsprobleem, herstel, troubleshooting]
wp: [B1-K1-W1, B1-K1-W2]
related: [geen-internet-diagnosepad, wifi-problemen-diagnosepad, dhcp-probleem-169-254-diagnosepad, sd-net-wifi-vergeet-netwerk-profiel-herstellen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer eenvoudige stappen (zoals Wi-Fi opnieuw verbinden, DNS-cache legen of herstarten) een hardnekkig verbindingsprobleem op Windows niet oplossen — bijvoorbeeld na een afgebroken Windows-update of een vastgelopen VPN-client — kan de TCP/IP- of Winsock-netwerkstack beschadigd zijn. Met dit stappenplan reset je de netwerkcomponenten gecontroleerd van licht naar zwaar, zonder onnodig VPN-profielen of certificaten te verliezen.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Netwerk werkt op andere apparaten, laptop geeft `Geen internet` op zowel Wi-Fi als kabel | Corrupte Winsock-catalogus of vastgelopen TCP/IP-stack | Voer `netsh winsock reset` en `netsh int ip reset` uit (als administrator) en herstart |
| Adapter blijft op `169.254.x.x` hangen ondanks werkende DHCP-server | Vastgelopen DHCP-client of adapterstatus | Voer `ipconfig /release` en `ipconfig /renew` uit, of herstart de adapter |
| VPN-client laat virtuele adapter achter waardoor al het verkeer blokkeert | Vastgelopen virtuele netwerkdriver van VPN-client | Herstart eerst de VPN-service of computer voordat je een volledige netwerkreset doet |
| Netwerkadapter heeft geel uitroepteken in Apparaatbeheer | Beschadigde of verouderde netwerkdriver | Installeer goedgekeurde driver opnieuw of laat 2e lijn ondersteunen |

## Stappenplan

1. **Belangrijk vooraf bij ondersteuning op afstand**: Zodra je de netwerkadapter of netwerkstack reset, wordt een overnamesessie (zoals Quick Assist of TeamViewer) direct verbroken! Houd daarom altijd telefonisch contact met de gebruiker en laat open documenten eerst opslaan.
2. **Stap 1 — Lichte reset (zonder herstart, geen dataverlies)**: Vernieuw de IP-lease en leeg de DNS-cache via de opdrachtprompt.

```cmd safe
ipconfig /release
ipconfig /flushdns
ipconfig /renew
```

3. **Stap 2 — TCP/IP en Winsock resetten (vereist administratorrechten en herstart)**: Open een opdrachtprompt **Als administrator uitvoeren** en voer onderstaande commando's uit.

```cmd safe
netsh winsock reset
netsh int ip reset
```

4. Start de laptop daarna volledig opnieuw op (**Start > Aan/uit > Opnieuw opstarten**; niet afsluiten met Snel opstarten).
5. **Stap 3 — Alleen als laatste redmiddel: Windows Netwerk opnieuw instellen**:
   - Open **Instellingen > Netwerk en internet > Geavanceerde netwerkinstellingen > Netwerk opnieuw instellen > Nu opnieuw instellen**.
   - **Let op**: Deze functie verwijdert alle opgeslagen Wi-Fi-profielen en kan handmatig geïnstalleerde VPN-clients of virtuele adapters resetten. Gebruik dit alleen na overleg of als stap 2 niets heeft opgelost.

## Voorbeeld

```text output
C:\Windows\System32> netsh winsock reset

De Winsock-catalogus is opnieuw ingesteld.
U moet de computer opnieuw opstarten om het opnieuw instellen te voltooien.

C:\Windows\System32> netsh int ip reset
Resetting Global, OK!
Resetting Interface, OK!
Resetting Unicast Address, OK!
Resetting Neighbor, OK!
Resetting Path, OK!
Resetting , OK!
Herstart de computer om deze actie te voltooien.

Ticketnotitie (M2612-0364):
- Na afgebroken VPN-update op Windows 11 had laptop geen internet meer op zowel Wi-Fi als Ethernet.
- Winsock en TCP/IP-stack gereset via netsh en laptop herstart.
- Na herstart direct geldig DHCP-adres ontvangen; internet, VPN en Teams werken weer volledig.
```

## Veelvoorkomende fouten

- Direct op **Netwerk opnieuw instellen** klikken terwijl een simpele herstart of `ipconfig /flushdns` genoeg was, waardoor de gebruiker alle thuis- en klant-Wi-Fi-wachtwoorden kwijt is.
- De computer na `netsh winsock reset` laten **Afsluiten** in plaats van **Opnieuw opstarten**; door Windows Snel opstarten (*Fast Startup*) wordt de kernel- en netwerkstack dan niet echt schoon opnieuw geladen.
- De reset uitvoeren zonder de gebruiker vooraf te waarschuwen dat de remote-sessie wordt verbroken en dat de laptop vijf minuten later automatisch opnieuw opstart (bij de Windows-knop *Netwerk opnieuw instellen*).

## Controle achteraf

- Controleer na de herstart of zowel Wi-Fi als (indien aanwezig) Ethernet een geldig IP-adres krijgen en of websites en Microsoft 365 bereikbaar zijn.
- Test ook of de zakelijke VPN-client nog goed start en verbinding kan maken.
- Blijft het probleem na een volledige reset bestaan, controleer dan Apparaatbeheer op hardwarefouten en escaleer naar de 2e lijn / Werkplekbeheer.
