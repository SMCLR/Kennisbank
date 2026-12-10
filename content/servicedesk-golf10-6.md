---
id: sd-hw-usb-c-thunderbolt-kabel-verschil
title: Waarom niet elke USB-C-kabel werkt voor beeldscherm en opladen (data, video, Power Delivery)
category: servicedesk
subcategory: Hardware en randapparatuur
description: Leg uit en stel vast waarom een USB-C-kabel wel oplaadt maar geen beeldscherm aanstuurt, of te weinig vermogen levert voor een laptop of dockingstation.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [USB-C, Thunderbolt, DisplayPort Alt Mode, USB Power Delivery]
tags: [USB-C, Thunderbolt, Power Delivery, DisplayPort Alt Mode, kabel, dockingstation, opladen, monitor, beeldscherm, randapparatuur]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-dockingstation-opladen-verbinding-diagnosepad, servicedesk-laptop-laadt-niet-op-usb-c-adapter-diagnose, servicedesk-beeldscherm-flikkert-kabel-dock-refresh-rate, sd-hw-laptop-bios-uefi-update-dock-firmware]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

USB-C is een fysieke connectorvorm en geen garantie voor alle functies. Op de servicedesk melden gebruikers regelmatig dat hun externe monitor zwart blijft of dat de laptop langzaam leegloopt via een dockingstation, terwijl ze "gewoon een USB-C-kabel" gebruiken. Met deze richtlijn herken je direct het verschil tussen laadkabels, datakabels, videosignaal via DisplayPort Alt Mode en Thunderbolt, zodat je zonder onnodige vervanging van dock of laptop de juiste kabel kiest.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Laptop laadt wel op, maar externe monitor geeft geen signaal | Gebruik van een telefoon-laadkabel (USB 2.0) zonder ondersteuning voor DisplayPort Alt Mode | Vervang door een gecertificeerde USB-C-kabel met video-ondersteuning (USB 3.2 Gen 2 / USB4 / Thunderbolt) |
| Monitor werkt wel, maar laptop geeft melding "Trage oplader" of laadt niet bij | Kabel of poort ondersteunt onvoldoende USB Power Delivery (bijv. max. 60W i.p.v. 100W) of te zwakke adapter | Controleer wattage op voedingsadapter en test met originele dock-kabel |
| Tweede monitor op dock werkt niet of resolutie blijft laag | Poort op laptop is USB-C zonder Thunderbolt of kabel ondersteunt onvoldoende bandbreedte | Controleer poortsymbool bij de laptop (bliksem = Thunderbolt, D-symbool = DisplayPort) |
| USB-poorten op monitor werken wel, maar beeld valt weg | Te lange passieve USB-C-kabel (> 1 tot 2 meter) veroorzaakt signaalverlies | Test met een korte gecertificeerde kabel (maximaal 1 meter) rechtstreeks op de juiste poort |

## Stappenplan

1. Inspecteer de fysieke aansluiting op de laptop: zoek naast de USB-C-poort naar een bliksemsymbool (Thunderbolt 3/4), een `D`-symbool (DisplayPort Alt Mode) of een batterij-/stekkersymbool (opladen). Niet elke USB-C-poort op een laptop ondersteunt video.
2. Controleer de kabel zelf op opdruk of dikte: dunne telefoonkabels ondersteunen vrijwel nooit videosignaal of hoog vermogen (100W). Gebruik bij voorkeur de meegeleverde kabel van het dockingstation of de USB-C-monitor.
3. Controleer in Windows of de USB-controller, Thunderbolt-controller en beeldschermadapter zonder fouten worden herkend.

```powershell safe
Get-PnpDevice -Class USB, Display, Monitor -Status Error, Degraded |
    Select-Object Class, FriendlyName, Status, InstanceId |
    Format-Table -AutoSize
```

4. Controleer de USB-verbindingsmeldingen via Windows Instellingen: open `Instellingen` > `Bluetooth en apparaten` > `USB` en schakel `Melding geven als er problemen zijn met de verbinding met USB-apparaten` in.
5. Wissel de kabel en test indien mogelijk op een tweede USB-C-poort van de laptop. Sluit de originele voedingsadapter rechtstreeks aan als je wilt uitsluiten of het probleem bij de stroomvoorziening of de data-/videoverbinding ligt.

## Voorbeeld

```text output
Ticketnummer : INC-2026-4812
Melder       : J. Vermeer (Thuiswerkplek)
Klacht       : Nieuwe USB-C-monitor laadt laptop wel op, maar blijft zwart ("No Signal").

Bevindingen:
- Gebruiker gebruikte een witte USB-C-laadkabel van een smartphone (alleen USB 2.0 + opladen).
- Laptop beschikt over twee USB-C-poorten met Thunderbolt 4-symbool.
- Get-PnpDevice toonde geen fouten op Display of USB; monitor verscheen niet als display-apparaat.

Oplossing:
- Kabel vervangen door de meegeleverde USB-C-kabel van de monitor (DisplayPort Alt Mode + 65W PD).
- Beeld op 2560x1440 @ 60Hz en opladen werkten direct na aansluiten.
```

## Veelvoorkomende fouten

- Aannemen dat elke USB-C-kabel identiek is omdat de stekker fysiek past.
- Een USB-C-verlengkabel of goedkope adapter ertussen plaatsen, wat Power Delivery-onderhandeling en videosignaal verstoort.
- De USB-C-kabel in een poort steken die alleen voor data bedoeld is (bij sommige laptops ondersteunt maar één van de USB-C-poorten video).
- Het dockingstation direct als defect aanmerken zonder eerst een bekende werkende Thunderbolt- of USB-C-videokabel te testen.

## Controle achteraf

Controleer samen met de gebruiker of zowel het beeld (juiste resolutie en verversingssnelheid), het opladen (batterij-icoon zonder waarschuwing voor trage lader) als de aangesloten USB-randapparatuur stabiel blijven. Noteer in het ticket welk type kabel en welke poort uiteindelijk werkten, en adviseer de gebruiker om de juiste kabel te labelen voor thuiswerkgebruik.

---
id: sd-hw-touchpad-werkt-niet-functietoets
title: Touchpad van laptop reageert niet meer: sneltoets, driver en Windows-instellingen controleren
category: servicedesk
subcategory: Hardware en randapparatuur
description: Los een niet-reagerend laptop-touchpad systematisch op via de functietoets, Windows-instellingen en het herinstalleren van het HID/I2C-stuurprogramma.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, HID-touchpad, Apparaatbeheer, PowerShell]
tags: [touchpad, trackpad, muiswijzer, functietoets, Fn-toets, HID, I2C, laptop, stuurprogramma, werkplek]
wp: [B1-K1-W1, B1-K1-W2]
related: [bluetooth-usb-monitor-diagnosepad, sd-hw-muis-draadloos-dongle-bluetooth-lag, sd-hw-laptop-bios-uefi-update-dock-firmware]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer het touchpad van een laptop plotseling niet meer reageert, kan een gebruiker onderweg of in een vergaderruimte nauwelijks doorwerken. In de praktijk blijkt het touchpad vaak per ongeluk uitgeschakeld via een sneltoets, een Windows-instelling bij aansluiten van een externe muis, of een vastgelopen I2C/HID-stuurprogramma. Met dit stappenplan herstel je de werking snel zonder onnodige hardware-omruil.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Touchpad reageert helemaal niet, externe muis werkt wel | Functietoets voor touchpad is per ongeluk ingedrukt of "Touchpad ingeschakeld laten bij muis" staat uit | Test `Fn` + touchpad-functietoets en controleer Windows Touchpad-instellingen |
| Klein lampje in de linkerbovenhoek van het touchpad brandt oranje/wit | Hardwarematige uitschakeling op HP/zakelijke laptops via dubbeltik op de hoek | Dubbeltik op het hoeklampje van het touchpad om weer in te schakelen |
| Touchpad verdwijnt volledig uit Windows Instellingen | I2C HID-apparaat of touchpad-stuurprogramma heeft een foutstatus of ontbreekt na update | Controleer Apparaatbeheer (`devmgmt.msc`) en herinstalleer het HID-apparaat |
| Cursor beweegt schokkerig of klikt spontaan | Vocht/vuil op touchpad, slechte aarding van niet-originele oplader of bolstaande accu onder touchpad | Reinig oppervlak, test op accu zonder lader en controleer behuizing op zwelling |

## Stappenplan

1. Controleer of de gebruiker met het toetsenbord kan navigeren (`Windows`-toets, `Tab`, pijltjestoetsen) of sluit tijdelijk een bedrade USB-muis aan om makkelijker te testen.
2. Controleer de fysieke sneltoets op het toetsenbord (vaak `Fn` + `F5`, `F6`, `F7`, `F9` of `F11` met een rechthoekig touchpad-icoon) en bij HP-laptops het kleine ledje linksboven op het touchpad zelf (dubbeltikken schakelt aan/uit).
3. Open de Windows-instellingen voor het touchpad rechtstreeks via het uitvoeren-venster (`Win + R`) met `ms-settings:devices-touchpad`:
   - Zet de schakelaar `Touchpad` op **Aan**.
   - Vouw `Touchpad` open en vink **Touchpad ingeschakeld laten wanneer een muis is aangesloten** aan als de gebruiker beide wil gebruiken.
4. Controleer via PowerShell de status van muis- en HID-apparaten om te zien of het touchpad door Windows wordt gedetecteerd of een foutcode meldt.

```powershell safe
Get-PnpDevice -Class Mouse, HIDClass |
    Where-Object { $_.FriendlyName -match 'Touchpad|I2C|HID-compliant' -or $_.Status -ne 'OK' } |
    Select-Object Class, FriendlyName, Status, InstanceId |
    Format-Table -AutoSize
```

5. Zie je in Apparaatbeheer (`devmgmt.msc`) onder `Human Interface Devices` een `I2C HID-apparaat` met een geel uitroepteken? Klik er rechts op, kies **Apparaat verwijderen** (vink het verwijderen van stuurprogrammasoftware niet aan) en herstart de laptop zodat Windows de driver schoon herlaadt.
6. Werkt het touchpad ook niet in het BIOS/UEFI-scherm (waarin Windows-drivers nog niet actief zijn)? Dan is de oorzaak vrijwel zeker een uitgeschakelde BIOS-optie of een defect touchpad/flatcable.

## Voorbeeld

```text output
Ticketnummer : INC-2026-4905
Melder       : M. Jansen (Sales)
Klacht       : Touchpad van zakelijke laptop werkt sinds vanochtend niet meer; externe muis werkt wel.

Bevindingen:
- Fn-sneltoets bood geen oplossing; in ms-settings:devices-touchpad was de optie Touchpad zichtbaar en stond op Aan.
- Get-PnpDevice toonde: HIDClass | I2C HID Device | Error (Code 10).
- In BIOS/UEFI bewoog de muiswijzer via het touchpad wel normaal -> hardware functioneert.

Oplossing:
- I2C HID Device in Apparaatbeheer verwijderd en laptop volledig opnieuw opgestart (niet Sluimerstand).
- Na herstart status OK; touchpad, scrollen met twee vingers en klikken werken weer volledig.
```

## Veelvoorkomende fouten

- Alleen "Afsluiten" gebruiken in plaats van "Opnieuw opstarten": door Windows Snel opstarten wordt een vastgelopen kernel-/I2C-driver niet opnieuw geïnitialiseerd.
- Vergeten om de behuizing te controleren bij een klikkend of stroef touchpad; een opbollende batterij drukt vaak van onderaf tegen het touchpad en vormt een veiligheidsrisico.
- Het touchpad in het BIOS vergeten te controleren voordat de laptop naar hardware-reparatie wordt gestuurd.

## Controle achteraf

Test samen met de gebruiker het verplaatsen van de cursor, links- en rechtsklikken en scrollen met twee vingers (zowel met als zonder aangesloten externe muis). Als het touchpad in het BIOS al niet reageert of de behuizing bol staat, schakel direct door naar werkplekbeheer voor veilige hardware-inname en vervangende laptop.

---
id: sd-hw-muis-draadloos-dongle-bluetooth-lag
title: Haperende draadloze muis of toetsenbord oplossen (USB 3.0-interferentie, batterij, pairing)
category: servicedesk
subcategory: Hardware en randapparatuur
description: Verhelp een stotterende, vertraagde of wegvallende draadloze muis of toetsenbord door 2,4 GHz USB 3.0-interferentie, batterijstatus en pairing gericht op te lossen.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Bluetooth, USB 2.4 GHz, Windows 11, Energiebeheer]
tags: [muis, toetsenbord, draadloos, dongle, Bluetooth, lag, haperingen, USB 3.0, interferentie, batterij]
wp: [B1-K1-W1, B1-K1-W2]
related: [bluetooth-usb-monitor-diagnosepad, sd-hw-touchpad-werkt-niet-functietoets, servicedesk-dockingstation-opladen-verbinding-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een draadloze muis die schokkerig beweegt of een toetsenbord dat aanslagen mist, kost gebruikers veel frustratie en lijkt vaak op een trage laptop. In werkelijkheid wordt dit meestal veroorzaakt door radiostoring rond 2,4 GHz (zoals een USB 3.0-poort naast de ontvanger), bijna lege batterijen, verkeerd energiebeheer of een vervuilde Bluetooth-koppeling. Met dit stappenplan spoor je de oorzaak binnen enkele minuten op.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Muis hapert vooral wanneer een USB-stick, webcam of dock op USB 3.0 actief is | USB 3.0-poorten en kabels genereren 2,4 GHz-ruis die de kleine USB-dongle stoort | Verplaats de dongle naar een USB 2.0-poort, de voorzijde van het dock of gebruik een kort USB-verlengkabeltje |
| Toetsenbord herhaalt letters of mist aanslagen na paar seconden inactiviteit | Bijna lege batterij of agressief Bluetooth/USB-energiebeheer (selectieve onderbreking) | Vervang batterijen en controleer energiebeheer van Bluetooth/USB-adapter |
| Muis beweegt onregelmatig op glazen of glanzend bureau | Optische sensor kan niet goed tracken op reflecterend oppervlak | Test met een matte muismat of een vel papier onder de muis |
| Bluetooth-muis valt steeds weg of verbindt niet meer na slaapstand | Corrupte Bluetooth-koppeling of verouderde Bluetooth-driver | Verwijder het apparaat in Windows Bluetooth-instellingen en koppel opnieuw |

## Stappenplan

1. Sluit eerst de basisoorzaken uit: vervang de batterijen door nieuwe (of laad het apparaat op via kabel) en test de muis op een mat oppervlak met een schone sensorlens.
2. Gebruikt de gebruiker een **2,4 GHz USB-dongle** (zoals Logitech Unifying/Bolt of Dell Universal Receiver)?
   - Haal de dongle weg naast actieve USB 3.0-kabels, externe SSD's of een druk bezette dock-achterzijde.
   - Plaats de dongle in een USB 2.0-poort of op zichtlijn aan de voorzijde van de monitor/dock.
3. Gebruikt de gebruiker **Bluetooth**? Open `Instellingen` > `Bluetooth en apparaten` > `Apparaten`, verwijder de muis of het toetsenbord volledig en voer de pairing opnieuw uit in koppelmodus.
4. Controleer via PowerShell de status van Bluetooth- en HID-apparaten en of er fouten of dubbele niet-actieve koppelingen aanwezig zijn.

```powershell safe
Get-PnpDevice -Class Bluetooth, Mouse, Keyboard |
    Where-Object { $_.Status -ne 'OK' -or $_.FriendlyName -match 'Bluetooth|Logi|Dell|HID' } |
    Select-Object Class, FriendlyName, Status |
    Format-Table -AutoSize
```

5. Controleer in Apparaatbeheer (`devmgmt.msc`) onder `Bluetooth` en `Universal Serial Bus-controllers` of de optie **De computer mag dit apparaat uitschakelen om energie te besparen** op de tab `Energiebeheer` de verbinding telkens laat inslapen (alleen aanpassen als beleid dit toestaat).
6. Test bij aanhoudende vertraging kort met een bedrade USB-muis. Als de bedrade muis ook hapert, ligt het probleem niet bij de draadloze verbinding maar bij CPU-belasting, grafische driver of Windows-prestaties.

## Voorbeeld

```text output
Ticketnummer : INC-2026-4938
Melder       : R. de Groot (HR)
Klacht       : Draadloze muis hapert elke middag tijdens Teams-gesprekken en bestandsbeheer.

Bevindingen:
- 2,4 GHz USB-dongle zat achter in het dockingstation direct naast de USB 3.0-kabel van een externe webcam.
- Batterijstatus was 85% (voldoende); bedrade testmuis bewoog volledig vloeiend.
- Zodra de webcam actief was, ontstond zichtbare vertraging door 2,4 GHz-interferentie.

Oplossing:
- Dongle verplaatst naar de USB-poort aan de voorzijde van het dockingstation (vrije zichtlijn naar muis).
- Muis reageerde direct vloeiend tijdens een testgesprek met actieve webcam.
```

## Veelvoorkomende fouten

- De hele muis- en toetsenbordset direct vervangen terwijl de nieuwe dongle op exact dezelfde storende USB 3.0-poort naast het dock wordt geplaatst.
- Alleen de batterij-indicator in software vertrouwen; sommige batterijen zakken onder belasting snel in spanning terwijl Windows nog 30% toont.
- Vergeten dat sommige draadloze muizen een kanaalknop (1/2/3) onderop hebben en per ongeluk op een ander profiel zijn gezet.

## Controle achteraf

Laat de gebruiker de muis vloeiend over alle schermen bewegen en een korte tekst typen terwijl eventuele andere USB-apparaten (zoals webcam of headset) actief zijn. Leg in het ticket vast of het om Bluetooth of een USB-dongle ging en welke poort of instelling het probleem verhielp.

---
id: sd-hw-headset-microfoon-te-zacht-agc
title: Microfoon klinkt te zacht of valt weg in vergaderingen: Windows-geluidsverbeteringen en dempknop
category: servicedesk
subcategory: Hardware en randapparatuur
description: Los klachten op over een te zachte, blikkerige of wegvallende microfoon door invoerapparaat, volumeregeling, geluidsverbeteringen en hardwaredempknop te controleren.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, Microsoft Teams, Audio-instellingen, USB-headset]
tags: [microfoon, headset, geluid, te zacht, AGC, geluidsverbeteringen, dempknop, Teams, audio, vergadering]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-bluetooth-headset-handsfree-geluidskwaliteit, bluetooth-usb-monitor-diagnosepad, servicedesk-webcam-zwart-beeld-vergadering-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens online vergaderingen melden collega's vaak dat een gebruiker "heel ver weg klinkt", dat woorden wegvallen of dat de microfoon helemaal niets doorgeeft. Dit komt meestal door een verkeerd gekozen microfoon (de ingebouwde laptopmicrofoon in plaats van de headset), een fysieke mute-knop op het snoer of de microfoonarm, of dubbele ruisonderdrukking door zowel Windows als Teams. Met dit stappenplan herstel je snel een heldere spraakoverdracht.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Collega's horen niets, terwijl microfoon in Teams niet gedempt staat | Fysieke mute-knop op de headsetkabel, opklapbare microfoonarm staat omhoog, of Windows-privacy blokkeert microfoon | Controleer fysieke mute-led, klap microfoonarm omlaag en controleer microfoonprivacy in Windows |
| Stem klinkt ver weg en hol, alsof gebruiker aan de andere kant van de kamer zit | Ingebouwde laptop- of webcammicrofoon is geselecteerd i.p.v. de headsetmicrofoon | Selecteer expliciet de headset als invoerapparaat in zowel Windows als Teams |
| Stem wordt tijdens het spreken steeds zachter of valt halverwege zinnen weg | Dubbele automatische versterking (AGC) of botsende Windows-geluidsverbeteringen en Teams-ruisonderdrukking | Schakel Windows-audioverbeteringen tijdelijk uit en controleer microfoonvolume |
| Microfoon werkt in Windows-test, maar niet in Teams of browser | Verkeerd apparaat geselecteerd in de app of microfoon exclusief geclaimd door andere applicatie | Stel invoerapparaat in per app en schakel exclusieve modus uit in `mmsys.cpl` |

## Stappenplan

1. Controleer eerst de fysieke bediening van de headset: staat de mute-knop op het snoer of de oorschelp uit (geen rood lampje), is de microfoonarm naar beneden geklapt en bevindt de microfoon zich op ongeveer twee vingers afstand van de mondhoek?
2. Open het klassieke Windows-geluidsvenster via `Win + R` en typ `mmsys.cpl`, ga naar het tabblad **Opnemen**:
   - Controleer of de juiste headset als **Standaardcommunicatieapparaat** (groen vinkje/telefoonicoon) staat ingesteld.
   - Praat normaal en kijk of de groene niveaubalk naast de headset uitslaat (en niet naast de interne laptopmicrofoon).
   - Open **Eigenschappen** > tabblad **Niveaus** en zet het microfoonvolume tussen 80% en 100%.
   - Open tabblad **Geavanceerd** en test het uitschakelen van **Audioverbeteringen inschakelen** en **Toepassingen de exclusieve controle over dit apparaat geven** als de stem wegvalt of vervormt.
3. Controleer via PowerShell of de audio-apparaten en Windows Audio-services actief en foutloos zijn.

```powershell safe
Get-Service -Name Audiosrv, AudioEndpointBuilder |
    Select-Object Name, Status, StartType |
    Format-Table -AutoSize

Get-PnpDevice -Class AudioEndpoint -Status OK, Error |
    Select-Object FriendlyName, Status |
    Format-Table -AutoSize
```

4. Controleer in Windows Instellingen onder `Privacy en beveiliging` > `Microfoon` of **Microfoontoegang** en toegang voor bureaublad-apps (zoals Microsoft Teams) aanstaan.
5. Open Microsoft Teams > `Instellingen` > `Apparaten`:
   - Selecteer bij **Microfoon** expliciet de headset.
   - Controleer **Microfoongevoeligheid automatisch aanpassen** (zet deze testgewijs uit als het volume tijdens het praten steeds wegzakt).
   - Voer via **Een testgesprek voeren** een opname uit en luister deze samen met de gebruiker terug.

## Voorbeeld

```text output
Ticketnummer : INC-2026-4971
Melder       : L. Bakker (Klantenservice)
Klacht       : Klanten verstaan medewerker slecht in Teams; stem klinkt zacht en valt weg aan het eind van zinnen.

Bevindingen:
- In Teams stond onder Microfoon nog 'Microphone Array (Intel Smart Sound Technology)' in plaats van 'Jabra Evolve2 40'.
- Daarnaast stonden zowel Windows-geluidsverbeteringen als hoge ruisonderdrukking in Teams tegelijk actief.
- Audiosrv en AudioEndpointBuilder hadden status Running.

Oplossing:
- Jabra-headset als standaardcommunicatieapparaat ingesteld in mmsys.cpl en geselecteerd in Teams.
- Microfoonniveau op 90% gezet en Windows-audioverbeteringen voor de headset uitgeschakeld.
- Testgesprek in Teams klonk helder, stabiel en zonder wegvallende lettergrepen.
```

## Veelvoorkomende fouten

- Alleen naar het volumepictogram in de taakbalk kijken (dat regelt alleen het afspeelvolume, niet het microfoonniveau).
- Een Bluetooth-headset beoordelen op het "Stereo"-profiel terwijl tijdens een gesprek automatisch naar het lagere "Hands-Free"-profiel wordt geschakeld.
- Vergeten om het USB-dock te omzeilen tijdens diagnose; een overbelaste of onvoldoende gevoede USB-hub kan USB-audio laten kraken of wegvallen.

## Controle achteraf

Laat de gebruiker een testgesprek in Teams of een spraakopname via Windows Geluidsrecorder terugluisteren. Noteer in het ticket welk headsetmodel is gebruikt, via welke poort deze is aangesloten en welke Windows- of Teams-instelling de oorzaak was.

---
id: sd-hw-laptop-scherm-helderheid-adaptief
title: Schermhelderheid past zichzelf steeds aan of werkt niet met functietoetsen oplossen
category: servicedesk
subcategory: Hardware en randapparatuur
description: Verhelp een laptopscherm dat ongewenst dimt of waarvan de helderheidstoetsen niet meer reageren door adaptieve helderheid, energieprofiel en grafische driver te corrigeren.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, Display Driver, Energiebeheer, Intel/AMD Graphics]
tags: [schermhelderheid, helderheid, adaptief, dimmen, functietoets, Fn-toets, beeldscherm, grafische driver, laptop, accu]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-beeldscherm-flikkert-kabel-dock-refresh-rate, sd-hw-touchpad-werkt-niet-functietoets, sd-hw-laptop-bios-uefi-update-dock-firmware]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers klagen regelmatig dat hun laptopscherm vanzelf donkerder en lichter wordt bij het wisselen tussen een licht en donker venster, of dat de helderheidsschuifregelaar en functietoetsen helemaal niets meer doen. Dit leidt tot vermoeide ogen en frustratie. Meestal ligt de oorzaak bij inhoudsafhankelijke helderheid (CABC), de omgevingslichtsensor of een generieke Microsoft Basic Display Adapter na een mislukte driverupdate.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Scherm wordt langzaam donkerder bij donkere apps en feller bij witte pagina's | Windows "Helderheid op basis van inhoud aanpassen" (CABC) of energiebesparing van Intel/AMD staat aan | Schakel inhoudsafhankelijke helderheid uit in Windows Instellingen en grafisch configuratiescherm |
| Helderheid verandert continu bij wisselend zonlicht of langsrijdend licht | Omgevingslichtsensor (Adaptive Brightness) reageert te agressief | Schakel "Helderheid automatisch aanpassen wanneer de belichting verandert" uit |
| Helderheidsschuif ontbreekt in Windows en functietoetsen doen niets | Beeldschermadapter draait op `Microsoft Basic Display Adapter` of grafische driver is gecrasht | Controleer `Display`-adapter in Apparaatbeheer en herstel of update de grafische driver |
| Functietoetsen voor helderheid werken niet, schuifregelaar in Windows werkt wel | `Fn Lock` staat omgekeerd of hotkey-hulpprogramma van de fabrikant is gestopt | Test met en zonder `Fn`-toets en controleer `Fn Lock` (vaak `Fn + Esc`) |

## Stappenplan

1. Open `Instellingen` > `Systeem` > `Beeldscherm` > vouw **Helderheid** uit (klik op het pijltje rechts naast de schuifregelaar):
   - Zet **Helderheid automatisch aanpassen wanneer de belichting verandert** op **Uit** (indien aanwezig).
   - Zet **Helderheid wijzigen op basis van inhoud** op **Uit** (in plaats van *Alleen op accu* of *Altijd*).
2. Controleer of Windows de juiste grafische driver en het interne paneel herkent met PowerShell.

```powershell safe
Get-PnpDevice -Class Display, Monitor |
    Select-Object Class, FriendlyName, Status |
    Format-Table -AutoSize

Get-CimInstance -Namespace root\WMI -ClassName WmiMonitorBrightness -ErrorAction SilentlyContinue |
    Select-Object CurrentBrightness, Levels
```

3. Zie je bij `Display` de naam `Microsoft Basic Display Adapter` of een foutstatus? Installeer of herstel dan de goedgekeurde grafische driver van de fabrikant (Intel, AMD of NVIDIA) via Windows Update of de zakelijke drivertool (zoals Dell Command Update, Lenovo Vantage of HP Support Assistant) en herstart de laptop.
4. Blijft het scherm op accuvoeding toch vanzelf dimmen? Controleer dan de energiebesparingsopties in het grafische configuratiescherm van de fabrikant (zoals *Display Power Saving Technology* in Intel Graphics Command Center of *Vari-Bright* in AMD Software) en schakel die uit.
5. Werkt de schuifregelaar in Windows wel, maar de toetsen op het toetsenbord niet? Test de combinatie met `Fn` ingedrukt en schakel `Fn Lock` (`Fn + Esc` of via BIOS) naar de voorkeur van de gebruiker.

## Voorbeeld

```text output
Ticketnummer : INC-2026-5014
Melder       : K. Vermeulen (Projectbeheer)
Klacht       : Laptopscherm wordt telkens donkerder zodra Outlook of donkere PDF wordt geopend; helderheid is onrustig.

Bevindingen:
- Get-PnpDevice toonde Intel(R) Iris(R) Xe Graphics (Status: OK) en Integrated Monitor (Status: OK).
- In Instellingen > Systeem > Beeldscherm > Helderheid stond 'Helderheid wijzigen op basis van inhoud' op 'Alleen op accu'.
- Daarnaast stond Display Power Saving actief in het Intel-profiel.

Oplossing:
- 'Helderheid wijzigen op basis van inhoud' op Uit gezet.
- Getest met wisselen tussen wit Word-document en donker venster op accu: helderheid blijft stabiel op 75%.
```

## Veelvoorkomende fouten

- De helderheid van een *externe* monitor proberen te regelen met de Windows-helderheidsschuifregelaar; externe schermen gebruiken hun eigen knoppen (OSD) en worden standaard niet via de laptop-helderheidsschuif geregeld.
- De grafische driver verwijderen zonder vooraf te controleren of Windows Update of het lokale driverpakket direct een vervangende driver kan terugplaatsen.
- Nachtlamp (blauwlichtfilter) verwarren met adaptieve helderheid; bij Nachtlamp wordt het scherm warmer/geler op vaste tijden.

## Controle achteraf

Test samen met de gebruiker zowel de functietoetsen op het toetsenbord als het wisselen tussen een donker en licht venster (op accu én op netstroom). Leg bij escalatie naar de 2e lijn de exacte driverversie van de beeldschermadapter en het laptopmodel vast in het ticket.

---
id: sd-hw-webcam-privacy-shutter-stuurprogramma
title: Laptopwebcam toont zwart/grijs slotje: fysieke schuif, functietoets of privacy-instelling
category: servicedesk
subcategory: Hardware en randapparatuur
description: Los een zwart beeld of grijs camera-slotje op de laptopwebcam op door fysieke privacy-shutter, cameratoets, Windows-privacy en cameradriver gericht te controleren.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, Webcam, Privacy-instellingen, Apparaatbeheer]
tags: [webcam, camera, zwart beeld, slotje, privacy shutter, schuifje, functietoets, Teams, stuurprogramma, werkplek]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-webcam-zwart-beeld-vergadering-diagnosepad, sd-hw-headset-microfoon-te-zacht-agc, sd-hw-laptop-bios-uefi-update-dock-firmware]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker die vlak voor een videovergadering een zwart beeld of een grijs scherm met een doorgestreept camera-icoon of slotje ziet, denkt vaak dat de webcam kapot is. Op moderne zakelijke laptops wordt dit in de meeste gevallen veroorzaakt door een fysieke privacy-schuif, een speciale cameraschakelaar op het toetsenbord of een geblokkeerde privacy-instelling in Windows. Met dit stappenplan herstel je het camerabeeld snel en gestructureerd.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Volledig zwart of donkerrood beeld, geen foutmelding, camera-led brandt wel | Fysieke privacy-shutter boven het scherm staat dicht (of sticker op de lens) | Schuif de fysieke schuif direct boven de lens open (vaak rood puntje zichtbaar als hij dicht zit) |
| Grijs vlak met doorgestreepte camera of slotje in beeld | Camerafunctietoets op het toetsenbord of elektronische privacy-schakelaar (aan de zijkant van de laptop) staat uit | Druk op de camera-sneltoets (bijv. `F8`/`F10` of met `Fn`) of schuif de zijschakelaar om |
| Foutmelding "We kunnen uw camera niet vinden" in Windows Camera-app | Camera uitgeschakeld in Apparaatbeheer, BIOS of stuurprogramma is vastgelopen | Controleer `Camera`-apparaten in Apparaatbeheer en herstart/herinstalleer driver |
| Camera werkt wel in Windows Camera-app, maar niet in Teams of browser | Windows-privacy blokkeert app-toegang of een andere app houdt de camera bezet | Controleer `ms-settings:privacy-webcam` en sluit andere vergaderapps volledig af |

## Stappenplan

1. Laat de gebruiker direct boven het laptopscherm kijken naar het fysieke schuifje over de cameralens (en bij sommige HP-modellen ook aan de zijkant van de behuizing voor een elektronische schakelaar). Een rood stipje of streepje betekent meestal dat de lens fysiek is afgedekt.
2. Controleer of er op de functietoetsenrij een toets met een camera-icoon zit (veelvoorkomend op Lenovo, HP en Dell). Test zowel zonder als met de `Fn`-toets terwijl de Windows-app **Camera** openstaat.
3. Open de Windows-privacyinstellingen via `Win + R` met `ms-settings:privacy-webcam`:
   - Controleer of **Cameratoegang** op **Aan** staat.
   - Controleer of **Apps toegang geven tot uw camera** én **Bureaublad-apps toegang geven tot uw camera** op **Aan** staan.
4. Controleer via PowerShell of de webcam door Windows wordt herkend en geen foutstatus heeft.

```powershell safe
Get-PnpDevice -Class Camera, Image |
    Select-Object Class, FriendlyName, Status, InstanceId |
    Format-Table -AutoSize
```

5. Test de camera altijd eerst in de ingebouwde Windows-app **Camera** (buiten Teams of browser om). Werkt het beeld daar wel, maar in Teams niet? Sluit dan concurrerende apps (Zoom, Webex, browser-tabbladen) en kies in Teams onder `Instellingen` > `Apparaten` > `Camera` expliciet de juiste camera (niet een virtuele camera).
6. Staat het camera-apparaat in Apparaatbeheer met een foutstatus of ontbreekt het helemaal? Klik in Apparaatbeheer op **Zoeken naar gewijzigde apparaten**, of verwijder het camera-apparaat en herstart de laptop volledig. Controleer bij aanhoudend ontbreken of de geïntegreerde camera in het BIOS/UEFI is ingeschakeld.

## Voorbeeld

```text output
Ticketnummer : INC-2026-5049
Melder       : E. de Vries (Directiesecretariaat)
Klacht       : Webcam toont grijs scherm met wit doorgestreept camera-icoon in zowel Teams als Windows Camera-app.

Bevindingen:
- Fysieke schuif boven het scherm stond open.
- Get-PnpDevice toonde Integrated Webcam met Status OK; Windows-privacy stond correct op Aan.
- Op het toetsenbord brandde het kleine ledje op de camerafunctietoets (F8).

Oplossing:
- Eenmaal op de camerafunctietoets (Fn + F8) gedrukt.
- Grijs slotje verdween direct en live camerabeeld verscheen in zowel Windows Camera als Teams.
```

## Veelvoorkomende fouten

- Direct Teams opnieuw installeren terwijl de Windows Camera-app nog niet is getest (waardoor je een hardware- of privacyschakelaar mist).
- Vergeten dat sommige beveiligingssoftware of endpoint-bescherming een eigen webcamblokkering heeft die een grijs slotje toont.
- Een externe USB-webcam én interne laptopcamera door elkaar halen bij een dichtgeklapte laptop in een dockingstation.

## Controle achteraf

Controleer samen met de gebruiker het live beeld in zowel de Windows Camera-app als de voorvertoning van Teams. Leg in het ticket vast welke schakelaar of instelling het probleem veroorzaakte, zodat de gebruiker dit voortaan zelf direct herkent.

---
id: sd-hw-printer-papierformaat-letter-vs-a4
title: Printer vraagt steeds om 'Letter'-papier in plaats van A4: lade- en driverinstellingen corrigeren
category: servicedesk
subcategory: Hardware en randapparatuur
description: Los het probleem op waarbij een netwerk- of Follow-Me-printer blijft vragen om Letter-papier terwijl alle laden gevuld zijn met A4.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows Print Spooler, Printerdriver, A4/Letter, PowerShell]
tags: [printer, papierformaat, Letter, A4, printopdracht, papierlade, printerdriver, Word, PDF, kantoorprinter]
wp: [B1-K1-W1, B1-K1-W2]
related: [printerproblemen-diagnosepad, servicedesk-printer-toner-papierstoring-onderhoudsmelding, sd-hw-printer-dubbelzijdig-kleur-standaard]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een van de meest voorkomende kantoorstoringen is een printer die stopt met afdrukken en op het display meldt: *Plaats Letter-papier in lade 1* (of *Load Letter in Tray 1*). De oorzaak zit vrijwel altijd in een mismatch tussen het documentformaat, de Windows-printervoorkeuren, de landinstelling (VS versus NL) of de papierlade-instelling op de printer zelf. Met dit stappenplan los je de oorzaak structureel op in plaats van telkens handmatig op "OK" te drukken bij de printer.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding verschijnt bij alle printopdrachten vanaf één specifieke laptop | Standaard papierformaat in de printervoorkeuren op die werkplek staat op `Letter` (vaak bij Engels/VS-profiel) | Wijzig standaard papierformaat in `Voorkeursinstellingen voor afdrukken` naar `A4` |
| Melding verschijnt alleen bij één specifiek Word- of PDF-document | Het brondocument zelf is opgemaakt op Amerikaans `Letter`-formaat | Stel in Word paginaformaat in op A4 of kies in PDF-viewer "Aanpassen aan papierformaat" (A4) |
| Melding verschijnt bij alle gebruikers op één specifieke printer | Fysieke papiergeleiders in de lade staan niet strak op A4 of lade is op het printerpaneel ingesteld op Letter | Controleer ladegeleiders en stel ladeformaat op het display van de printer in op A4 |
| Printer vraagt om Letter terwijl driver op A4 staat | Standaardinstellingen op de printserver (Driver Defaults) staan nog op Letter | Controleer driver-standaardinstellingen op de printserver of meld dit bij de 2e lijn |

## Stappenplan

1. Bepaal eerst de reikwijdte: heeft **één gebruiker** het probleem, komt het alleen voor bij **één document**, of hebben **alle collega's** er last van bij die printer?
2. Controleer op de Windows-werkplek de huidige papierformaat-instelling van de geïnstalleerde printers via PowerShell.

```powershell safe
Get-Printer | ForEach-Object {
    $cfg = Get-PrintConfiguration -PrinterName $_.Name -ErrorAction SilentlyContinue
    [PSCustomObject]@{
        PrinterName = $_.Name
        PaperSize   = $cfg.PaperSize
        DuplexMode  = $cfg.DuplexingMode
        Color       = $cfg.Color
    }
} | Format-Table -AutoSize
```

3. Staat `PaperSize` op `Letter` of `NA Letter`? Wijzig dit direct via `Instellingen` > `Bluetooth en apparaten` > `Printers en scanners` > kies de printer > **Voorkeursinstellingen voor afdrukken** > zet papierformaat op **A4** en klik op **Toepassen**. Of gebruik voor een lokale/gebruikersvoorkeur:

```powershell safe
Set-PrintConfiguration -PrinterName "FollowMe-Printer" -PaperSize A4
```

4. Controleer bij Microsoft Word of de gebruiker een document met Letter-opmaak afdrukt: ga in Word naar `Bestand` > `Opties` > `Geavanceerd` > sectie **Afdrukken** en vink **Inhoud schalen voor A4- of 8,5 x 11"-papierformaten** aan.
5. Controleer bij PDF's (Edge, Chrome of Adobe Acrobat) in het afdrukvenster onder **Meer instellingen** of het papierformaat op **A4** staat en kies **Passend op papier** (Fit to printable area).
6. Hebben meerdere gebruikers hetzelfde probleem op één printer? Controleer dan op het bedieningspaneel van de printer (of via de webinterface) of Lade 1/2 op **A4** staat en of de blauwe/grijze papiergeleiders in de lade strak tegen het A4-papier aansluiten.

## Voorbeeld

```text output
Ticketnummer : INC-2026-5088
Melder       : P. Hendriks (Inkoop)
Klacht       : Multifunctional op 2e verdieping blijft hangen met melding 'Load Letter in Bypass Tray' bij printen van offertes.

Bevindingen:
- Andere collega's konden probleemloos A4 printen op dezelfde printer -> printerlade zelf stond correct op A4.
- Get-PrintConfiguration op werkplek van melder toonde: PaperSize = Letter (na installatie met Engels Windows-profiel).
- Daarnaast bleek de aangeleverde leveranciers-PDF opgemaakt op Letter-formaat.

Oplossing:
- Standaard papierformaat van FollowMe-printer gewijzigd naar A4.
- In Adobe Acrobat afdrukinstelling 'Passend' (Fit) met A4 gekozen.
- Testpagina en offerte kwamen direct zonder onderbreking uit Lade 1 op A4.
```

## Veelvoorkomende fouten

- Alleen het papierformaat in de applicatie aanpassen zonder de algemene voorkeursinstellingen van de printer in Windows te controleren, waardoor het probleem bij de volgende opdracht terugkeert.
- Vergeten dat Windows bij een nieuw account met regio **Verenigde Staten** automatisch `Letter` als standaard papierformaat kiest voor nieuw gekoppelde printers.
- Bij een gedeelde netwerkprinter denken dat de lokale gebruiker de server-defaults heeft aangepast, terwijl een printserver-beleid de instelling bij heraanmelden weer overschrijft.

## Controle achteraf

Laat de gebruiker een nieuwe testpagina én het oorspronkelijke probleemdocument afdrukken en controleer of de opdracht direct zonder melding op het printerdisplay uit de juiste A4-lade komt. Escaleer naar de 2e lijn (printbeheer) als de standaardinstelling op de printserver op Letter staat.

---
id: sd-hw-printer-dubbelzijdig-kleur-standaard
title: Standaard printvoorkeuren (zwart-wit, dubbelzijdig, Follow-Me) instellen op Windows-werkplek
category: servicedesk
subcategory: Hardware en randapparatuur
description: Stel duurzame en consistente standaard printvoorkeuren zoals zwart-wit en dubbelzijdig afdrukken correct in op een Windows-werkplek met Follow-Me-printing.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows Print Spooler, Follow-Me Printing, Printervoorkeuren, PowerShell]
tags: [printer, printvoorkeuren, dubbelzijdig, duplex, zwart-wit, kleur, Follow-Me, standaardprinter, kostenbesparing, Windows 11]
wp: [B1-K1-W1, B1-K1-W2]
related: [printerproblemen-diagnosepad, sd-hw-printer-papierformaat-letter-vs-a4, servicedesk-printer-toner-papierstoring-onderhoudsmelding]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel organisaties werken met Follow-Me-printing waarbij afdrukken standaard in zwart-wit en dubbelzijdig (duplex) worden ingesteld om papier- en tonerkosten te beperken. Gebruikers bellen de servicedesk wanneer hun voorkeuren steeds terugspringen, wanneer ze een eenmalige kleurenafdruk nodig hebben, of wanneer Windows steeds automatisch de verkeerde standaardprinter kiest. Met deze procedure stel je de printvoorkeuren netjes en blijvend in.

## Overzicht van instellingen en niveaus

| Instellingsniveau | Waar stel je het in | Effect |
| --- | --- | --- |
| Standaardprinter van Windows | `Instellingen` > `Printers en scanners` | Bepaalt welke printer standaard gekozen wordt (zet "Windows mijn standaardprinter laten beheren" uit voor vast gedrag) |
| Gebruikersvoorkeuren per printer | `Voorkeursinstellingen voor afdrukken` (Printing Preferences) | Geldt als standaard voor alle toekomstige printopdrachten van deze gebruiker op deze wachtrij |
| Eenmalige opdracht in applicatie | Afdrukdialoog in Word, Excel, Outlook of browser | Overschrijft de standaard alleen voor deze ene printopdracht (bijv. eenmalig enkelzijdig of kleur) |
| Printserver-standaard (beheer) | Printserver > `Printereigenschappen` > `Geavanceerd` > `Standaardinstellingen` | Bepaalt de afgedwongen basisinstelling voor alle gebruikers op de Follow-Me-wachtrij |

## Stappenplan

1. Open `Instellingen` > `Bluetooth en apparaten` > `Printers en scanners`:
   - Schakel **Windows mijn standaardprinter laten beheren** uit als de standaardprinter steeds ongewenst verspringt naar "Microsoft Print to PDF" of een thuisprinter.
   - Klik op de zakelijke wachtrij (bijvoorbeeld `FollowMe-ZwartWit` of `FollowMe-Print`) en klik op **Als standaard instellen**.
2. Controleer de huidige printvoorkeuren via PowerShell voordat je wijzigingen aanbrengt.

```powershell safe
Get-PrintConfiguration -PrinterName "FollowMe-Print" |
    Select-Object PrinterName, Color, DuplexingMode, PaperSize |
    Format-Table -AutoSize
```

3. Pas de gewenste standaardvoorkeuren aan via `Printers en scanners` > kies de printer > **Voorkeursinstellingen voor afdrukken**:
   - **Dubbelzijdig**: kies `Dubbelzijdig (lange zijde)` (TwoSidedLongEdge) voor staande documenten.
   - **Kleurmodus**: kies `Zwart-wit` / `Grijstinten` als standaard, tenzij de gebruiker een goedgekeurde kleurwachtrij gebruikt.
   - **Papierformaat**: controleer dat `A4` is geselecteerd.
4. Je kunt dezelfde gebruikersvoorkeur ook snel instellen met PowerShell:

```powershell safe
Set-PrintConfiguration -PrinterName "FollowMe-Print" -Color $false -DuplexingMode TwoSidedLongEdge -PaperSize A4
```

5. Leg de gebruiker uit hoe een eenmalige uitzondering werkt: kies in Word, PDF of browser bij `Afdrukken` onder **Printereigenschappen** tijdelijk voor *Kleur* of *Enkelzijdig*, zonder de blijvende standaard te wijzigen.
6. Springt de instelling bij elke nieuwe afdruk toch terug naar zwart-wit of enkelzijdig? Controleer dan of er een organisatorisch printbeleid (zoals PaperCut, uniFLOW of SafeQ) actief is dat op de Follow-Me-wachtrij kleur blokkeert of een aparte wachtrij voor kleur vereist.

## Voorbeeld

```text output
Ticketnummer : SR-2026-5112
Melder       : T. van Leeuwen (Marketing)
Verzoek      : Standaardprinter springt telkens naar Print to PDF en afdrukken komen enkelzijdig uit de Follow-Me-printer.

Uitgevoerde stappen:
- 'Windows mijn standaardprinter laten beheren' uitgeschakeld en 'FollowMe-Print' als vaste standaard ingesteld.
- Via Get-PrintConfiguration bleek DuplexingMode op OneSided te staan.
- Set-PrintConfiguration uitgevoerd: Color = False, DuplexingMode = TwoSidedLongEdge, PaperSize = A4.
- Gebruiker laten zien hoe een eenmalige kleurenpresentatie via Printereigenschappen kan worden gekozen.
```

## Veelvoorkomende fouten

- `TwoSidedShortEdge` (korte zijde) kiezen voor gewone A4-tekstdocumenten, waardoor elke achterkant ondersteboven wordt afgedrukt.
- Vergeten dat "Windows mijn standaardprinter laten beheren" standaard aanstaat in Windows 10/11 en de laatst gebruikte PDF-printer tot standaard maakt.
- Proberen kleur af te dwingen in de lokale Windows-driver terwijl het Follow-Me-systeem (serverzijde) kleur alleen toestaat op een geautoriseerde gebruikersgroep.

## Controle achteraf

Laat de gebruiker een document van twee pagina's verzenden naar de Follow-Me-wachtrij en controleren in het afdrukvoorbeeld (en aan de printer) of het standaard dubbelzijdig en in de juiste kleurmodus wordt afgedrukt. Noteer in het ticket welke wachtrij als standaard is ingesteld.

---
id: sd-hw-scanner-twain-wia-werkt-niet
title: Document- of badgescanner wordt niet herkend door applicatie: WIA-service en USB-poort controleren
category: servicedesk
subcategory: Hardware en randapparatuur
description: Los problemen op waarbij een USB-document- of badgescanner niet wordt herkend door Windows of een scanapplicatie via WIA-service, USB-poort en TWAIN/WIA-driver.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows Image Acquisition (WIA), TWAIN, USB, Apparaatbeheer]
tags: [scanner, documentscanner, badgescanner, WIA, TWAIN, StiSvc, USB-poort, driver, randapparatuur, werkplek]
wp: [B1-K1-W1, B1-K1-W2]
related: [bluetooth-usb-monitor-diagnosepad, servicedesk-dockingstation-opladen-verbinding-diagnosepad, sd-hw-usb-c-thunderbolt-kabel-verschil]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aan balies, op financiële afdelingen en in de zorg zijn USB-documentscanners en pas-/badgescanners onmisbaar. Wanneer een scanapplicatie meldt dat er geen scanner is gevonden, ligt de oorzaak vaak niet bij defecte hardware maar bij een gestopte Windows Image Acquisition-service (`StiSvc`), een USB-poort via een niet-gevoed dockingstation, of een mismatch tussen een 32-bits/64-bits TWAIN- en WIA-stuurprogramma.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Scanner staat aan en is zichtbaar in Apparaatbeheer, maar scan-app vindt geen apparaat | Windows-service `StiSvc` (Windows Image Acquisition) is gestopt of hangt | Controleer en herstart de service `StiSvc` en afhankelijke services |
| Scanner verdwijnt tijdens scannen of start helemaal niet op | Aangesloten op een onvoldoende gevoede USB-hub of achterzijde van monitor/dock | Sluit de scanner met de originele USB-kabel rechtstreeks aan op een USB-poort van de pc/laptop |
| Scanner werkt wel in Windows Faxen en Scannen, maar niet in vakapplicatie | Vakapplicatie vereist een specifieke TWAIN-driver (vaak 32-bits) i.p.v. generieke WIA-driver | Controleer in de applicatie-instellingen de gekozen scanbron (TWAIN vs. WIA) en installeer fabrikantdriver |
| Geel uitroepteken in Apparaatbeheer onder `Beeldapparaten` | Corrupt of ontbrekend stuurprogramma na Windows-update | Verwijder het apparaat in Apparaatbeheer, koppel los en installeer goedgekeurde fabrikantdriver |

## Stappenplan

1. Controleer de fysieke aansluiting: brandt de voedingsled van de scanner, zit de aparte netadapter (indien aanwezig) goed aangesloten en is de USB-kabel rechtstreeks op de werkplek aangesloten (niet via een passieve USB-hub)?
2. Controleer via PowerShell de status van de WIA-service (`StiSvc`) en de gedetecteerde beeldapparaten.

```powershell safe
Get-Service -Name StiSvc, ShellHWDetection |
    Select-Object Name, DisplayName, Status, StartType |
    Format-Table -AutoSize

Get-PnpDevice -Class Image |
    Select-Object FriendlyName, Status, InstanceId |
    Format-Table -AutoSize
```

3. Staat `StiSvc` op `Stopped` of reageert de scanner niet meer? Start of herstart de service (met beheerrechten):

```powershell safe
Restart-Service -Name StiSvc -Force
```

4. Test de scanner eerst buiten de vakapplicatie om met de ingebouwde Windows-app **Windows Scan** of **Windows Faxen en scannen** (`wfs.exe`):
   - Werkt scannen hier wel, dan is de hardware en WIA-koppeling in orde en ligt de oorzaak in de configuratie of TWAIN-bron van de vakapplicatie.
   - Werkt scannen hier ook niet, test dan een andere USB-poort en andere USB-kabel.
5. Controleer in de vakapplicatie onder `Scanner selecteren` of de juiste bron (bijvoorbeeld `TWAIN` of `WIA` met het exacte modelnummer) is aangevinkt. Sommige oudere 32-bits balie-applicaties zien alleen de 32-bits TWAIN-driver van de fabrikant en niet de standaard WIA-driver van Windows.
6. Herinstalleer indien nodig het volledige driverpakket van de fabrikant (met de USB-kabel losgekoppeld totdat de installer vraagt om aan te sluiten) en herstart de werkplek.

## Voorbeeld

```text output
Ticketnummer : INC-2026-5156
Melder       : A. Yilmaz (Receptie / Balie)
Klacht       : Documentscanner wordt sinds vanochtend niet meer gevonden door het DMS-scansysteem.

Bevindingen:
- Scanner was na herinrichting van de balie aangesloten op de USB-hub van het beeldscherm.
- Get-PnpDevice -Class Image toonde geen actief apparaat; Get-Service StiSvc had status Running.
- Na rechtstreeks aansluiten op de achterzijde van de werkplek verscheen het apparaat direct met Status OK.

Oplossing:
- Scanner permanent aangesloten op directe USB-poort van de mini-pc.
- In het DMS-programma de juiste TWAIN-bron opnieuw geselecteerd en testdocument succesvol ingescand.
```

## Veelvoorkomende fouten

- Alleen de generieke Windows-driver laten staan terwijl de vakapplicatie expliciet een fabrikant-TWAIN-driver nodig heeft voor dubbelzijdig scannen of barcodeherkenning.
- De USB-kabel van een scanner al aangesloten laten tijdens het installeren van een oudere fabrikantdriver, waardoor Windows de verkeerde driver koppelt.
- Vergeten om bij netwerk-/USB-scanners met eigen voeding te controleren of de aan/uit-knop of transportvergrendeling (lock switch) aan de onderzijde is omgezet.

## Controle achteraf

Scan samen met de gebruiker een testpagina (en indien van toepassing dubbelzijdig of via de documentinvoer) vanuit de daadwerkelijke vakapplicatie. Noteer bij doorzetten naar de 2e lijn het exacte scannermodel, serienummer, de driverversie en of Windows Scan het apparaat wel zag.

---
id: sd-hw-laptop-bios-uefi-update-dock-firmware
title: Wanneer en hoe je dockingstation-firmware en BIOS-updates veilig uitvoert bij werkplekklachten
category: servicedesk
subcategory: Hardware en randapparatuur
description: Voer BIOS/UEFI- en dockingstation-firmware-updates gecontroleerd en veilig uit om hardnekkige USB-C-, laad- en beeldschermstoringen op te lossen zonder de hardware te beschadigen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [BIOS/UEFI, Firmware, BitLocker, Dockingstation]
tags: [BIOS, UEFI, firmware, dockingstation, USB-C, BitLocker, herstelsleutel, update, werkplekbeheer, hardware]
wp: [B1-K1-W2, B1-K3-W2]
related: [servicedesk-dockingstation-opladen-verbinding-diagnosepad, servicedesk-beeldscherm-flikkert-kabel-dock-refresh-rate, servicedesk-laptop-oververhitting-ventilator-geluid-diagnose, sd-hw-usb-c-thunderbolt-kabel-verschil]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hardnekkige werkplekklachten — zoals wegvallende externe monitoren, een USB-C-dockingstation dat niet stabiel oplaadt, een continu blazende ventilator of een slaapstand waaruit de laptop niet meer ontwaakt — worden vaak opgelost door een BIOS/UEFI-update of een firmware-update van het dockingstation. Omdat een onderbroken firmware-update een laptop of dock onbruikbaar kan maken of een BitLocker-herstelscherm kan triggeren, volg je hiervoor altijd een veilige, vaste procedure.

## Wanneer wel en wanneer niet updaten

| Situatie | Firmware/BIOS-update zinvol? | Aandachtspunt |
| --- | --- | --- |
| Terugkerend flikkerend beeld, wegvallend USB-C-dock of oplaadproblemen ondanks goede kabel | Ja, vaak direct de oplossing | Controleer eerst release notes van fabrikant op bekende dock/Thunderbolt-fixes |
| Beveiligingsadvies of bekende kwetsbaarheid vanuit werkplekbeheer | Ja, gepland via beheertool | Volg standaard change- of Intune/SCCM-uitrolbeleid |
| Eenmalige softwarecrash in Outlook of browser | Nee | Los eerst de applicatie- of Windows-oorzaak op; geen onnodig firmware-risico |
| Laptop heeft minder dan 30% accu en geen originele netadapter bij de hand | Nee, uitstellen | Stroomuitval tijdens flashen kan het moederbord of dock permanent beschadigen |

## Stappenplan

1. Controleer eerst de huidige BIOS-versie, het laptopmodel en de BitLocker-status via PowerShell voordat je een update start.

```powershell safe
Get-CimInstance -ClassName Win32_BIOS |
    Select-Object Manufacturer, SMBIOSBIOSVersion, ReleaseDate |
    Format-List

Get-CimInstance -ClassName Win32_ComputerSystem |
    Select-Object Manufacturer, Model
```

2. Controleer of de BitLocker-herstelsleutel veilig is opgeslagen in Microsoft Entra ID of Active Directory voordat je het BIOS bijwerkt. Pauzeer BitLocker indien voorgeschreven (met beheerrechten) zodat de gebruiker na de herstart niet vastloopt op een blauw BitLocker-herstelscherm:

```powershell safe
manage-bde -status C:
```

3. Zorg voor veilige randvoorwaarden:
   - Sluit de **originele netadapter** aan (accuniveau minimaal 30-50%).
   - Sluit alle openstaande documenten en vergaderapps van de gebruiker.
   - Koppel bij een **BIOS-update** bij voorkeur onnodige USB-sticks en randapparatuur los; laat bij een **dock-firmware-update** juist de laptop met het dock en de eigen dock-voeding verbonden.
4. Voer de update uitsluitend uit via het officiële, door de organisatie goedgekeurde beheer- of fabrikantpakket (zoals Dell Command Update, Lenovo Commercial Vantage, HP Image Assistant of Windows Update via Intune).
5. Informeer de gebruiker expliciet dat het scherm tijdens de update zwart kan worden, ventilatoren tijdelijk op volle snelheid kunnen draaien en de laptop meerdere keren kan herstarten. Schakel de laptop of het dock **nooit** uit tijdens dit proces.
6. Herstart na afloop van een dock-firmware-update zowel de laptop als het dockingstation (haal de stroomkabel van het dock 10 seconden los nadat de update meldt dat deze volledig is afgerond).

## Voorbeeld

```text output
Ticketnummer : INC-2026-5203
Melder       : S. Kramer (Advies)
Klacht       : Externe monitoren via USB-C-dockingstation vallen 3 tot 4 keer per dag kort uit; kabel al vervangen.

Bevindingen:
- Win32_BIOS toonde BIOS-versie van 18 maanden oud; dock draaide nog op fabrieksfirmware.
- BitLocker-herstelsleutel vooraf geverifieerd in Entra ID; laptop aangesloten op originele 65W-voeding (accu 82%).

Uitgevoerde acties:
- Via goedgekeurde fabrikanttool eerst BIOS-update en Thunderbolt-driver geinstalleerd en laptop herstart.
- Vervolgens dockingstation-firmware bijgewerkt en dock na afronding 10 seconden spanningsloos gemaakt.
- Beide monitoren (2560x1440 @ 60Hz), netwerk en opladen werkten na herstart stabiel zonder uitval.
```

## Veelvoorkomende fouten

- Een BIOS-update op afstand starten zonder vooraf te controleren of de BitLocker-herstelsleutel beschikbaar is in het beheersysteem (waardoor een thuiswerker direct is buitengesloten).
- De laptop dichtklappen of het dockingstation loskoppelen zodra het scherm zwart wordt tijdens het flashen.
- Een BIOS-update uitvoeren terwijl de laptop alleen op accu draait of via een te zwakke USB-C-telefoonlader is aangesloten.
- Vergeten om na een dock-firmware-update ook de bijbehorende Thunderbolt- of DisplayLink-driver in Windows bij te werken.

## Escalatie en afronding

Controleer na de herstart via `Win32_BIOS` of de nieuwe versie actief is, verifieer of BitLocker weer op `Protection On` staat en test samen met de gebruiker alle aangesloten apparaten (monitoren, netwerk, audio en opladen). Noteer de oude en nieuwe BIOS-/firmwareversie in het ticket. Escaleer naar werkplekbeheer (2e lijn) als een update door beleid wordt geblokkeerd of als de hardware na een stroomonderbreking niet meer opstart.
