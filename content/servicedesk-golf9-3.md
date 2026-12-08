---
id: servicedesk-wifi-geen-internet-wel-verbonden-diagnosepad
title: Wi-Fi verbonden maar geen internet: diagnosepad
category: servicedesk
subcategory: Netwerkstoringen
description: Systematisch diagnosepad voor Windows-werkplekken die wel met een Wi-Fi-netwerk verbonden zijn, maar geen internettoegang krijgen.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Servicedesk, Windows, Netwerken, Wi-Fi]
tags: [wifi, geen internet, verbonden geen internet, dhcp, dns, captive portal, apipa, default gateway, wifi troubleshooting, no internet secured, netwerkstoring, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [geen-internet-diagnosepad, wifi-problemen-diagnosepad, vpn-problemen-diagnosepad, servicedesk-snelkoppeling-netwerkmap-werkt-niet-thuis]
status: practice
errorcodes: []
source: Servicedesk-troubleshootingpraktijk en Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker ziet de melding *Verbonden, geen internet* bij Wi-Fi. Met dit diagnosepad stel je snel vast of de oorzaak ligt bij de IP-toewijzing (DHCP), een captive portal, de standaardgateway, DNS-omzetting of een vastgelopen VPN- of proxy-instelling.

## Diagnosestappen

1. **Bepaal de reikwijdte en locatie van de melding.** Vraag of de gebruiker op het bedrijfsnetwerk, een gastennetwerk of thuis-Wi-Fi zit en of andere apparaten op hetzelfde SSID wel internet hebben.
   - *Beslismoment*: Werkt geen enkel apparaat op hetzelfde Wi-Fi-netwerk? Dan ligt de oorzaak vrijwel zeker bij de router, internetlijn of het zakelijke access point; meld een centrale storing of laat de thuisrouter herstarten.
2. **Controleer of een captive portal de verbinding blokkeert.** Op gastennetwerken, hotels en treinen moet eerst een inlogpagina geaccepteerd worden voordat verkeer naar buiten mag.
   - *Beslismoment*: Opent een standaard HTTP-pagina of de browser een aanmeldscherm? Laat de gebruiker eerst akkoord geven en test daarna opnieuw.
3. **Lees de IP-configuratie van de Wi-Fi-adapter uit.** Voer onderstaand controlecommando uit om IPv4-adres, subnetmasker, standaardgateway en DNS-servers te zien.

```cmd safe
ipconfig /all
```

4. **Beoordeel het IP-adres en test de verbinding stapsgewijs (laag voor laag).** Gebruik de beslismatrix hieronder om de uitkomst te interpreteren.

| Waarneming | Waarschijnlijke oorzaak | Directe vervolgactie |
|---|---|---|
| IP begint met `169.254.x.x` (APIPA) | Geen geldig antwoord van DHCP-server | Vernieuw lease met `ipconfig /release` en `ipconfig /renew`, of vergeet het SSID en verbind opnieuw |
| Geldig IP, maar `ping` naar gateway faalt | Verkeerde VLAN, AP-probleem of client-firewall | Controleer of gebruiker op het juiste SSID zit; herstart Wi-Fi-adapter of verbind testgewijs bekabeld |
| Gateway en `1.1.1.1` reageren, maar domeinnaam niet | DNS-server onbereikbaar of verouderde DNS-cache | Voer `ipconfig /flushdns` uit en test naamomzetting met `nslookup` |
| Alles reageert op `ping`, alleen browsers werken niet | Actieve proxy, split-tunnel/kill-switch VPN of verlopen certificaat | Controleer Windows-proxyinstellingen en sluit tijdelijk de VPN-client |

5. **Test gateway, extern IP en DNS-naamomzetting.** Vervang het voorbeeldadres van de gateway door de werkelijke waarde uit stap 3.

```cmd safe
ping -n 2 192.168.10.1
ping -n 2 1.1.1.1
nslookup microsoft.com
```

   - *Beslismoment*: Faalt alleen `nslookup` terwijl `ping 1.1.1.1` slaagt? Controleer of er handmatige DNS-servers op de Wi-Fi-adapter staan ingesteld (vaak achtergebleven na oud onderhoud) en zet deze terug op automatisch via DHCP.
6. **Controleer proxy en VPN-kill-switch.** Controleer onder *Instellingen > Netwerk en internet > Proxy* of een onbereikbare bedrijfsproxy actief is terwijl de gebruiker buiten kantoor werkt. Controleer ook of een VPN-client blijft hangen op *Verbinding herstellen*.
7. **Escaleer gericht wanneer lokaal herstel niet helpt.** Noteer in het ticket het SSID, het gekregen IP-adres, de gateway, de uitkomst van de pings en of een ander apparaat op dezelfde plek wel werkt.

## Voorbeeld

```text output
Draadloze LAN-adapter Wi-Fi:
   DHCP ingeschakeld . . . . . . . . : Ja
   IPv4-adres. . . . . . . . . . . . : 10.24.12.88(Voorkeur)
   Standaardgateway. . . . . . . . . : 10.24.12.1
   DNS-servers . . . . . . . . . . . : 192.168.99.5

C:\> ping -n 2 1.1.1.1
Antwoord van 1.1.1.1: bytes=32 tijd=14 ms TTL=57

C:\> nslookup microsoft.com
DNS request timed out.
    timeout was 2 seconds.
*** Time-out bij aanvraag aan UnKnown
```

In dit voorbeeld werkt de netwerklaag tot aan internet (`1.1.1.1`), maar staat een niet-bereikbare vaste DNS-server (`192.168.99.5`) op de adapter. Terugzetten naar automatisch DNS-adres ophalen lost de storing direct op.

## Veelvoorkomende fouten

- Direct een netwerkreset uitvoeren zonder eerst `ipconfig /all` uit te lezen, waardoor nuttige diagnose-informatie verdwijnt en opgeslagen bedrijfs-Wi-Fi-profielen weg zijn.
- Alleen testen met een browser; een proxy- of certificaatprobleem lijkt dan onterecht op een netwerkstoring.
- Vergeten dat Windows-status *Geen internet* soms achterloopt door NCSI-caching, terwijl internet na een herstelstap al wel werkt.
- Een verouderde VPN-sessie of vliegtuigstand/hardware-schakelaar over het hoofd zien.

## Controle achteraf

- De gebruiker kan minimaal twee externe websites (zoals `microsoft.com` en een zakelijke webapplicatie) openen zonder foutmelding.
- De Wi-Fi-status in het systeemvak toont *Verbonden, beveiligd* zonder waarschuwingsicoon.
- Bij escalatie naar netwerkbeheer (2e lijn) zijn SSID, tijdstip, IP-adres, gateway en ping/DNS-resultaten volledig vastgelegd in het ticket.

---
id: servicedesk-laptop-laadt-niet-op-usb-c-adapter-diagnose
title: Laptop laadt niet op via USB-C-adapter: diagnose
category: servicedesk
subcategory: Hardware en randapparatuur
description: Stapsgewijze diagnose voor een zakelijke laptop die aangesloten op een USB-C-lader of dockingstation niet of te traag oplaadt.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Servicedesk, Windows, Hardware, USB-C]
tags: [laptop laadt niet op, usb-c, power delivery, usb-c pd, adapter, accu, dockingstation, batterijstatus, powercfg, plugged in not charging, hardwarestoring, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-smartcard-token-lezer-niet-herkend-diagnose, servicedesk-wifi-geen-internet-wel-verbonden-diagnosepad]
status: practice
errorcodes: []
source: Servicedesk-troubleshootingpraktijk en Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaststellen waarom een laptop via USB-C niet oplaadt of op een vast percentage blijft staan. Je maakt gericht onderscheid tussen een te zwakke adapter, een verkeerde USB-C-poort, een batterijbeschermingsinstelling, een vastgelopen embedded controller (EC) of een defecte lader/accu.

## Diagnosestappen

1. **Controleer de fysieke aansluiting en het wattage van de lader.** Veel zakelijke laptops vereisen minimaal 45 W of 65 W via USB-C Power Delivery (PD); een telefoonlader van 15-20 W of een losse datakabel zonder PD-ondersteuning werkt niet of extreem langzaam.
   - *Beslismoment*: Gebruikt de medewerker een eigen telefoonlader of een ongecertificeerde kabel? Laat eerst de originele adapter direct in een werkend stopcontact testen (zonder stekkerblok of dock ertussen).
2. **Controleer of de gebruikte USB-C-poort laden ondersteunt.** Niet elke USB-C-poort op een laptop ondersteunt stroomtoevoer; let op het bliksem- of stekkericoon naast de poort. Inspecteer de poort voorzichtig op stof, speling of zichtbare schade.
3. **Lees de batterij- en laadstatus uit in Windows.** Vergelijk wat het accu-icoon aangeeft (*Aangesloten, wordt opgeladen* versus *Aangesloten, niet aan het opladen*) en genereer indien nodig een batterijrapport.

```powershell safe
Get-CimInstance -ClassName Win32_Battery | Select-Object Name, BatteryStatus, EstimatedChargeRemaining, DesignVoltage
```

4. **Beoordeel het laadgedrag met de tabel hieronder.**

| Situatie | Waarschijnlijke oorzaak | Actie |
|---|---|---|
| Blijft stabiel rond 80% hangen (*niet aan het opladen*) | Accu-besparingsmodus van fabrikant (bijv. Lenovo Vantage, Dell Power Manager, BIOS-drempel) | Leg uit aan gebruiker of pas drempel aan als volledig laden onderweg nodig is |
| Laadt wel via losse adapter, maar niet via dock | Dock levert onvoldoende wattage, defecte dock-kabel of verouderde dock-firmware | Test dock-voeding, vervang USB-C-kabel tussen dock en laptop, plan firmware-update |
| Geen ledje, geen reactie op bekende werkende adapter | Vastgelopen embedded controller (EC) of defecte USB-C-poort/moederbord | Voer een harde power-reset uit (stap 5); bij geen herstel hardwaremelding aanmaken |
| Laadt alleen onder een bepaalde hoek van de stekker | Versleten kabel of losgeraakte USB-C-connector | Vervang direct de lader om kortsluiting of vonkvorming te voorkomen |

5. **Voer een power-reset (EC-reset) uit bij een volledig niet-reagerende laadpoort.** Laat de gebruiker Windows volledig afsluiten, alle kabels en het dock loskoppelen en de aan/uit-knop 15 tot 20 seconden ingedrukt houden. Sluit daarna alleen de originele adapter aan en start de laptop opnieuw op.
   - *Beslismoment*: Begint de laptop na de power-reset weer te laden? Controleer direct op uitstaande BIOS- en Thunderbolt/USB-C-driverupdates via het beheerportaal.
6. **Verifieer de gezondheid van de accu bij snelle uitval of foutmeldingen.** Maak een batterijrapport aan om *Design Capacity* en *Full Charge Capacity* te vergelijken.

```cmd safe
powercfg /batteryreport /output "%TEMP%\battery-report.html"
```

7. **Registreer bij hardwaredefect een duidelijke vervangings- of reparatiemelding.** Vermeld serienummer, typenummer van de adapter, geteste kruisproef (andere lader/andere poort) en of de laptop nog opstart op batterij.

## Voorbeeld

```text output
Name                     : DELL 7FMXV34
BatteryStatus            : 2
EstimatedChargeRemaining : 79
DesignVoltage            : 15200

Opmerking: BatteryStatus 2 betekent 'AC-voeding aangesloten'.
Na controle in Dell Power Manager stond 'Primarily AC Use' (max. 80%) actief.
Adapter en USB-C-poort zijn technisch in orde.
```

## Veelvoorkomende fouten

- Een nieuwe adapter bestellen zonder een kruisproef te doen met een bekend werkende USB-C-lader of ander stopcontact.
- Een 80%-laadlimiet (accubescherming) aanzien voor een defecte accu of kapotte oplader.
- Een USB-C-datakabel van een smartphone gebruiken die geen Power Delivery ondersteunt voor 65 W of hoger.
- Een beschadigde of heet wordende USB-C-connector blijven testen in plaats van het apparaat direct veilig buiten gebruik te stellen.

## Controle achteraf

- Het accupercentage stijgt merkbaar binnen enkele minuten met de originele adapter of via het dockingstation.
- De laadled op de laptop brandt stabiel en Windows meldt geen waarschuwing over een te zwakke lader (*trage oplader*).
- Bij een geconstateerd hardwaredefect is het serienummer, de kruisproef en een eventuele leenlaptop vastgelegd in het servicedeskticket.

---
id: servicedesk-smartcard-token-lezer-niet-herkend-diagnose
title: Smartcard- of tokenlezer niet herkend in Windows
category: servicedesk
subcategory: Hardware en randapparatuur
description: Diagnosepad wanneer Windows een USB-smartcardlezer, YubiKey of authenticatietoken niet herkent of geen certificaat kan uitlezen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Servicedesk, Windows, Hardware, Beveiliging]
tags: [smartcard, tokenlezer, cardreader, scardsvr, certutil, usb-token, yubikey, pkcs, apparaatbeheer, smart card service, authenticatie, servicedesk]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-laptop-laadt-niet-op-usb-c-adapter-diagnose, toegang-geweigerd-rechten-diagnosepad]
status: practice
errorcodes: []
source: Servicedesk-troubleshootingpraktijk en Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaststellen waarom een smartcardlezer (zoals een UZI-pas-, eHerkenning-, PKIoverheid- of bedrijfsbadge-lezer) of USB-token niet door Windows of de applicatie wordt herkend, en de storing veilig oplossen zonder beveiligingsregels te omzeilen.

## Diagnosestappen

1. **Controleer de fysieke aansluiting en kaartplaatsing.** Laat de gebruiker de lezer rechtstreeks op een USB-poort van de laptop aansluiten (dus niet via een onversterkte USB-hub of monitor) en controleer of de smartcard met de gouden chip naar boven/binnen volledig in de sleuf zit.
   - *Beslismoment*: Brandt er helemaal geen statuslampje en geeft Windows geen USB-geluid op meerdere poorten? Test de lezer zo mogelijk op een tweede werkplek om een kabel- of hardwaredefect uit te sluiten.
2. **Controleer de Windows Smart Card-services.** Zonder de service `SCardSvr` kunnen browsers en zakelijke applicaties geen enkele lezer aanspreken.

```powershell safe
Get-Service SCardSvr, ScDeviceEnum, SCPolicySvc | Select-Object Name, Status, StartType
```

   - *Beslismoment*: Staat `SCardSvr` op `Stopped` of `Disabled`? Start de service (met beheerrechten als het beleid dat toestaat) of controleer of een groepsbeleid of beveiligingsagent de service blokkeert.
3. **Controleer of Windows de lezer en kaart op apparaatsniveau ziet.** Gebruik zowel Apparaatbeheer (sectie *Smartcardlezers* en *Smartcards*) als `certutil` om te zien of het probleem bij de lezer, de driver of de pas zelf zit.

```cmd safe
certutil -scinfo
```

4. **Interpreteer de uitkomst met onderstaande tabel.**

| Waarneming | Waarschijnlijke oorzaak | Vervolgactie |
|---|---|---|
| Lezer verschijnt als *Onbekend apparaat* of met geel uitroepteken | Ontbrekende of beschadigde CCID-/fabrikantdriver | Installeer goedgekeurde driver via Software Center/Intune of voer Windows Update uit |
| Lezer wel zichtbaar, maar `certutil -scinfo` meldt geen kaart | Verkeerd om ingestoken pas, vuile chip of defecte kaart | Chip voorzichtig schoonvegen met droge doek, kaart opnieuw plaatsen, testen met reservekaart |
| Kaart wordt gelezen door Windows, maar niet in browser/app | Middleware (bijv. SafeNet/ActivClient/PKI-middleware) mist of browserextensie is uit | Controleer of de vereiste middleware draait en herstart alle browservensters |
| Kaart wordt herkend, maar inloggen faalt met certificaatfout | Verlopen certificaat, ingetrokken pas of verkeerde pincode/geblokkeerde pas | Controleer vervaldatum in `certutil`-uitvoer; verwijs voor deblokkering naar uitgevende instantie |

5. **Controleer remote-sessies (RDP/VDI/Citrix) indien van toepassing.** Als de gebruiker op een externe werkplek of virtuele desktop werkt, moet smartcard-redirection in de sessie zijn ingeschakeld; lokaal werkt de kaart dan wel, maar in de externe omgeving niet.
6. **Beveiligingsgrens bewaken.** Vraag nooit om de pincode van de gebruiker, typ de pincode niet mee via schermovername en maak geen kopieën van persoonlijke certificaten.
7. **Escaleer volledig gedocumenteerd naar de 2e lijn of identiteitsbeheer.** Noteer merk en model van de lezer, status van `SCardSvr`, uitkomst van `certutil -scinfo` (zonder pincode) en in welke applicatie het fout gaat.

## Voorbeeld

```text output
The Microsoft Smart Card Resource Manager is running.
Current reader/card status:
Readers: 1
  0: OMNIKEY CardMan 3x21 0
--- Reader: OMNIKEY CardMan 3x21 0
--- Status: SCARD_STATE_PRESENT | SCARD_STATE_UNPOWERED
--- Status: The card is available for use.
---   Card: (geen ATR-reactie / kaart niet leesbaar)
```

In dit voorbeeld wordt de USB-lezer (`OMNIKEY CardMan 3x21 0`) correct door Windows herkend en draait `SCardSvr`, maar levert de ingestoken pas geen geldige reactie. Controle op kaartoriëntatie of een test met een tweede pas toont direct aan of de pas defect is.

## Veelvoorkomende fouten

- De pincode van een gebruiker vragen of laten voorlezen tijdens remote support; dat is in strijd met informatiebeveiliging en kan tot blokkade van de pas leiden.
- Alleen de browser herstarten terwijl een achtergrondproces of de vereiste smartcard-middleware ontbreekt.
- Ongecontroleerde drivers downloaden van willekeurige websites in plaats van de goedgekeurde bedrijfsdistributie te gebruiken.
- Vergeten te vragen of de gebruiker via RDP of Citrix werkt, waar smartcard-redirection de oorzaak is.

## Controle achteraf

- De lezer staat foutloos onder *Smartcardlezers* in Apparaatbeheer en `SCardSvr` heeft status `Running`.
- De gebruiker kan zelfstandig met eigen pincode aanmelden in de doelapplicatie zonder foutmelding.
- Eventuele geblokkeerde of verlopen passen zijn correct doorgestuurd naar de beheerder of uitgevende instantie met duidelijke ticketnotitie.

---
id: servicedesk-snelkoppeling-netwerkmap-werkt-niet-thuis
title: Snelkoppeling naar netwerkmap werkt niet vanuit huis
category: servicedesk
subcategory: Netwerkstoringen
description: Diagnosepad voor thuiswerkers bij wie een snelkoppeling of schijfletter naar een bedrijfsnetwerkmap wel op kantoor maar niet thuis opent.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Servicedesk, Windows, Netwerken, VPN]
tags: [netwerkmap, thuiswerken, vpn, smb, unc-pad, snelkoppeling, netwerkschijf, net use, dns-suffix, offline files, file share, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [vpn-problemen-diagnosepad, toegang-geweigerd-rechten-diagnosepad, servicedesk-wifi-geen-internet-wel-verbonden-diagnosepad, servicedesk-bestandsrechten-aanvraag-goedkeuring-eigenaar]
status: practice
errorcodes: []
source: Servicedesk-troubleshootingpraktijk en Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Achterhalen waarom een snelkoppeling of toegewezen netwerkschijf (zoals `S:\` of `\\fileserver\afdeling`) op kantoor wel werkt, maar op een thuiswerkplek een foutmelding geeft zoals *Netwerkpad niet gevonden* of *Kan geen verbinding maken*.

## Diagnosestappen

1. **Controleer eerst of de zakelijke VPN-verbinding actief is.** Interne bestandsservers (SMB op TCP-poort 445) zijn om veiligheidsredenen niet rechtstreeks vanaf internet bereikbaar.
   - *Beslismoment*: Is de VPN niet verbonden? Laat de gebruiker eerst aanmelden op de bedrijfs-VPN en open daarna de snelkoppeling opnieuw.
2. **Inspecteer het doelpad van de snelkoppeling.** Klik met rechts op de snelkoppeling en kies *Eigenschappen* om te zien of deze verwijst naar een schijfletter (bijvoorbeeld `G:\Projecten`), een korte servernaam (`\\srv-fs01\data`) of een volledige domeinnaam (`\\srv-fs01.bedrijf.local\data`).
3. **Controleer actieve schijfkoppelingen en bereikbaarheid via PowerShell.** Voer onderstaande veilige controles uit terwijl de VPN verbonden is.

```powershell safe
net use
Resolve-DnsName srv-fs01.bedrijf.local
Test-NetConnection -ComputerName srv-fs01.bedrijf.local -Port 445
```

4. **Gebruik de beslismatrix om de exacte oorzaak te bepalen.**

| Testresultaat | Oorzaak | Oplossing |
|---|---|---|
| `net use` toont `Niet beschikbaar` op schijfletter, maar UNC-pad opent wel | Schijfletter is bij aanmelden gemist omdat VPN nog niet actief was | Open eerst het UNC-pad of herstel de schijfletter nadat de VPN is gestart |
| Korte naam (`srv-fs01`) faalt, maar FQDN (`srv-fs01.bedrijf.local`) werkt wel | DNS-zoeksuffix wordt niet goed meegegeven over VPN | Laat snelkoppeling verwijzen naar de FQDN (of DFS-naam) en meld suffix-issue bij netwerkbeheer |
| `Resolve-DnsName` slaagt, maar `TcpTestSucceeded` op poort 445 is `False` | Firewall, VPN-route of thuisrouter/ISP blokkeert SMB of split-tunnel mist subnet | Controleer VPN-profiel; escaleer met servernaam, VPN-IP en uitkomst naar 2e lijn |
| Verbinding lukt, maar melding is *Toegang geweigerd* | Geen VPN-storing maar NTFS-/share-rechten of verlopen Kerberos-ticket | Laat gebruiker vergrendelen en opnieuw aanmelden met VPN actief, of volg het rechtendiagnosepad |

5. **Vernieuw de schijfletter zonder bestanden te verliezen.** Als de snelkoppeling naar een schijfletter wijst (bijvoorbeeld `S:\`) die een rood kruis toont, klik er één keer op in Verkenner nadat de VPN verbonden is, of koppel de schijf opnieuw via het volledige UNC-/DFS-pad.
   - *Beslismoment*: Werkt het via de DFS-naam (zoals `\\bedrijf.local\shares\afdeling`) maar niet via een oude losse servernaam? Pas de snelkoppeling aan op het officiële DFS-pad zodat de gebruiker ook bij servermigraties bereikbaar blijft.
6. **Controleer op verouderde referenties of wachtwoordwijziging.** Als het wachtwoord thuis is gewijzigd terwijl de VPN niet verbonden was, kunnen gecachete inloggegevens afwijken. Laat de gebruiker Windows kort vergrendelen (`Win + L`) en opnieuw ontgrendelen terwijl de VPN verbonden is.

## Voorbeeld

```text output
Status       Lokaal    Extern                           Netwerk
-------------------------------------------------------------------------------
Niet besch.  S:        \\srv-fs01\afdeling              Microsoft Windows-netwerk

ComputerName     : srv-fs01.bedrijf.local
RemoteAddress    : 10.40.5.12
RemotePort       : 445
TcpTestSucceeded : True
```

Uit deze uitvoer blijkt dat de VPN-verbinding en SMB-poort 445 naar `srv-fs01.bedrijf.local` gewoon werken, maar dat `S:` bij het inloggen als *Niet beschikbaar* is gemarkeerd en de snelkoppeling de korte naam gebruikte. Na openen via de FQDN is de netwerkmap direct bereikbaar.

## Veelvoorkomende fouten

- Direct een nieuwe schijfletter aanmaken terwijl de VPN nog uitstaat of vastzit op *Verbinding maken*.
- Vergeten dat sommige snelkoppelingen hard naar een schijfletter wijzen die thuis pas actief wordt na handmatig herverbinden of na een herstart van het aanmeldscript.
- Het probleem direct als rechtenfout behandelen terwijl de foutmelding *Netwerkpad niet gevonden* (netwerk/DNS) aangeeft.
- Een verouderde directe servernaam doorgeven in plaats van het ondersteunde DFS-pad van de organisatie.

## Controle achteraf

- De gebruiker kan de snelkoppeling op het bureaublad of in Verkenner rechtstreeks openen en een testbestand lezen.
- De schijfletter toont status `OK` in `net use` wanneer de VPN actief is.
- De gebruiker weet dat eerst de VPN verbonden moet worden voordat interne netwerkmappen vanuit huis geopend kunnen worden.

---
id: servicedesk-bestandsrechten-aanvraag-goedkeuring-eigenaar
title: Bestandsrechten aanvragen met goedkeuring van mapeigenaar
category: servicedesk
subcategory: Rechten en toegang
description: Servicedeskprocedure voor het veilig verwerken van een aanvraag voor map- of bestandsrechten na aantoonbare goedkeuring van de data-eigenaar.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Servicedesk, Windows, Active Directory, Rechtenbeheer]
tags: [bestandsrechten, ntfs, data-eigenaar, goedkeuring, rechtenaanvraag, security group, agdlp, least privilege, toegang aanvragen, topdesk, active directory, servicedesk]
wp: [B1-K1-W1, B1-K1-W3]
related: [toegang-geweigerd-rechten-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-snelkoppeling-netwerkmap-werkt-niet-thuis]
status: practice
errorcodes: []
source: Servicedesk-troubleshootingpraktijk en Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een verzoek om toegang tot een netwerkmap of projectmap zorgvuldig, controleerbaar en volgens het principe van *least privilege* afhandelen. Rechten worden uitsluitend toegekend via de juiste beveiligingsgroep en pas nadat de geregistreerde mapeigenaar (data-eigenaar) schriftelijk akkoord heeft gegeven.

## Procedurestappen

1. **Verzamel de verplichte gegevens in het ticket.** Controleer of de aanvraag compleet is voordat je beoordeling of goedkeuring opstart: volledige naam en gebruikersnaam van de ontvanger, het exacte UNC- of DFS-pad (niet alleen een schijfletter), het gevraagde recht (*Alleen lezen* of *Wijzigen*) en de reden of einddatum bij tijdelijke toegang.
   - *Beslismoment*: Ontbreekt het exacte mappad of vraagt de aanvrager om "dezelfde rechten als collega X"? Vraag eerst om het concrete mappad en gewenste rechtenniveau; blind spiegelen van collega's veroorzaakt onbedoelde overrechten.
2. **Identificeer de officiële mapeigenaar en bijbehorende beveiligingsgroep.** Raadpleeg het rechtenregister, de CMDB of de groepsomschrijving in Active Directory (`ManagedBy` / omschrijving) om te zien wie bevoegd is om akkoord te geven.

```powershell safe
Get-ADGroup -Identity "DL_FS_Projecten_RW" -Properties ManagedBy, Description | Select-Object Name, ManagedBy, Description
```

3. **Vraag aantoonbare goedkeuring aan de data-eigenaar.** Stuur het goedkeuringsverzoek via het ticketsysteem (bijv. TOPdesk-autorisatie) of koppel de e-mailbevestiging van de eigenaar direct aan het ticket. Mondelinge toestemming via telefoon of chat zonder vastlegging is niet voldoende voor audits.
   - *Beslismoment*: Reageert iemand anders dan de geregistreerde eigenaar (bijvoorbeeld een collega zonder mandaat)? Wijs dat vriendelijk af en vraag goedkeuring bij de aangewezen eigenaar of diens officiële plaatsvervanger.
4. **Bepaal het juiste toegangsniveau en de juiste groep (AGDLP-principe).** Kies altijd de laagst noodzakelijke rol aan de hand van onderstaande tabel.

| Gevraagd gebruik | Passend recht | Standaard aanpak |
|---|---|---|
| Alleen documenten inzien of kopiëren | Lezen (`Read` / `R`) | Gebruiker toevoegen aan de bijbehorende Read-beveiligingsgroep |
| Documenten aanmaken, bewerken en verwijderen | Wijzigen (`Modify` / `RW`) | Gebruiker toevoegen aan de bijbehorende Modify-beveiligingsgroep |
| Rechten op mappen zelf beheren | Volledig beheer (`Full Control`) | Niet standaard aan eindgebruikers geven; altijd toetsen met 2e lijn en security |
| Tijdelijke project- of stagetoegang | Lezen of Wijzigen met einddatum | Einddatum vastleggen in ticket of agendataak voor tijdige intrekking |

5. **Voer de wijziging uit via de beveiligingsgroep (nooit rechtstreeks op het gebruikersaccount).** Voeg het gebruikersaccount toe aan de juiste rol- of domeinlokale groep (of zet het goedgekeurde ticket door naar de 2e lijn als de 1e lijn geen AD-schrijfrechten heeft). Leg de onderbouwing vast met een gestructureerde ticketnotitie:

```text safe
[Rechtenwijziging uitgevoerd]
Gebruiker: j.janssen
Doelmap: \\bedrijf.local\shares\Financien\Jaarcijfers2026
Toegekend recht: Alleen lezen (groep: GG_FS_Financien_Jaarcijfers_R)
Goedkeuring: P. de Vries (mapeigenaar), akkoord ontvangen op 06-12-2026 via TOPdesk
Einddatum: n.v.t. (vaste functie)
```

6. **Informeer de gebruiker over het verversen van het aanmeldticket.** Nieuwe groepslidmaatschappen in Active Directory worden pas actief nadat de gebruiker zich heeft afgemeld en opnieuw heeft aangemeld (of de werkplek opnieuw opstart), met verbinding naar het bedrijfsnetwerk of de VPN.

## Voorbeeld

```text output
Ticket: M2612-0418 | Aanvraag: bestandsrechten
Aanvrager : s.bakker
Doelmap   : \\bedrijf.local\shares\Projecten\KlantA
Gevraagd  : Wijzigen (RW)
Eigenaar  : m.vermeer (geregistreerd in CMDB als mapeigenaar)
Akkoord   : Goedgekeurd op 06-12-2026 10:14 (referentie: autorisatiestap #2)
Actie     : s.bakker toegevoegd aan GG_Projecten_KlantA_RW
Advies    : Gebruiker gevraagd opnieuw aan te melden voor vernieuwen Kerberos-token.
```

## Veelvoorkomende fouten

- Rechten toekennen op basis van "ik heb het hard nodig" zonder vastgelegde goedkeuring van de data-eigenaar.
- Een individueel gebruikersaccount rechtstreeks op de NTFS-ACL van een map plaatsen in plaats van via de gestandaardiseerde beveiligingsgroep.
- Alle groepen van een collega kopiëren, waardoor de gebruiker onbedoeld toegang krijgt tot vertrouwelijke HR- of financiële mappen.
- Vergeten aan de gebruiker te melden dat opnieuw aanmelden nodig is, waardoor de gebruiker ten onrechte meldt dat de rechten nog niet werken.

## Controle achteraf

- Het groepslidmaatschap is geverifieerd in Active Directory en de goedkeuring van de eigenaar is herleidbaar gekoppeld aan het ticket.
- De gebruiker heeft zich opnieuw aangemeld en bevestigt dat de map met het gevraagde recht (lezen of wijzigen) toegankelijk is.
- Bij tijdelijke toegang is een opvolgdatum voor het intrekken van de rechten vastgelegd.
