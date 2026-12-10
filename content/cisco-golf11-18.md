---
id: cisco-nxos-upgrade-install-all
title: Een Cisco Nexus-switch upgraden met install all
category: cisco
subcategory: datacenter
description: Controleer vooraf de compatibiliteit en de impact en voer daarna de NX-OS-upgrade uit met install all.
kind: procedure
platform: Cisco NX-OS (Nexus 9000 en vergelijkbare Nexus-switches)
difficulty: gevorderd
tech: [Cisco NX-OS, Nexus, install all, bootflash]
tags: [upgrade, nx-os, impactanalyse, compatibiliteit, herstart]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco NX-OS | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een upgrade van NX-OS vervangt het besturingssysteem van de switch en laadt de modules opnieuw. Met het commando install all voer je de upgrade in één keer uit: de image wordt gecontroleerd, geïnstalleerd en de switch herstart daarna. Dit artikel laat zien hoe je vooraf controleert of de upgrade past, welke impact hij heeft en hoe je hem uitvoert.

## Voorbereiding

Controleer eerst de huidige versie en de vrije ruimte op bootflash:

```cisco safe
show version
dir bootflash:
```

Zet de nieuwe image op bootflash via een beveiligd kanaal, bijvoorbeeld SCP of SFTP. Bereken daarna de checksum en vergelijk die met de waarde op de downloadpagina van de leverancier:

```cisco safe
show file bootflash:<image> sha512sum
```

Sla de configuratie op en bewaar ook een kopie buiten de switch:

```cisco change
copy running-config startup-config
```

## Compatibiliteit en impact controleren

Voer deze controles uit voordat je de upgrade start. Ze veranderen niets aan de switch:

```cisco safe
show incompatibility nxos bootflash:<image>
show install all impact nxos bootflash:<image>
```

Het eerste commando meldt onderdelen van de huidige configuratie die niet samengaan met de nieuwe versie. Het tweede laat zien welke modules opnieuw worden geladen en of het dataverkeer wordt onderbroken. Lees de uitvoer altijd na en stop bij een waarschuwing.

## Upgrade uitvoeren

Start de upgrade met het pad naar de image:

```cisco change
install all nxos bootflash:<image>
```

De switch vraagt om bevestiging. Lees de samenvatting nog eens na en typ alleen y als de impact past bij het onderhoudsvenster. De switch herstart daarna. Volg de voortgang via de console. Als de switch weer bereikbaar is, bekijk je het verloop met:

```cisco safe
show install all status
```

Wijzig tijdens de installatie geen configuratie en start geen tweede upgrade.

## Veelgemaakte fouten

- **Geen onderhoudsvenster**: de herstart onderbreekt het verkeer. Plan de upgrade buiten de productietijd en informeer de betrokkenen.
- **Verkeerde image**: niet elke image past op elk Nexus-model. Controleer de platformspecifieke bestandsnaam.
- **Te weinig ruimte**: is bootflash vol, dan kun je de image niet kopiëren of mislukt de installatie. Ruim eerst op.

## Controle achteraf

Controleer na de herstart met show version of de nieuwe versie actief is. Controleer met show module dat alle modules online zijn en met show interface brief dat de poorten de verwachte status hebben. Test daarna het verkeer naar een bekende host.

---
id: cisco-iosxe-packet-trace-router
title: Packet trace op IOS XE-routers: zien wat er met een pakket gebeurt
category: cisco
subcategory: troubleshooting
description: Volg met platform condition en de packet-trace functie de verwerking van één verkeersstroom op een IOS XE-apparaat.
kind: troubleshooting
platform: Cisco IOS XE-routers (ISR 4000, ASR 1000 en Catalyst 8000)
difficulty: gevorderd
tech: [Cisco IOS XE, Packet trace, Debug, ACL]
tags: [packet trace, platform condition, verkeersanalyse, drops, forwarding]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco IOS XE | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms weet je niet waarom een pakket wordt weggegooid of naar de verkeerde interface gaat. De gewone show-commando's tonen dan alleen de tellers. Met de packet-trace functie van IOS XE volg je per pakket de stappen die het apparaat doorloopt, zoals de ingangsinterface, ACL-controles, NAT en de uitgangsinterface. Dit artikel beschrijft hoe je één verkeersstroom afbakent en de uitkomst leest.

## Voorwaarden

Packet trace kost geheugen en CPU. Gebruik het in een korte, gerichte test en niet onbewaakt op een apparaat met veel verkeer. De functie hoort bij IOS XE-routers; op Catalyst 9000-switches werkt deze aanpak niet. Controleer met het vraagteken welke opties jouw versie heeft:

```cisco safe
show platform packet-trace ?
debug platform packet-trace ?
```

## Verkeer afbakenen en trace aanzetten

Beperk de trace met een voorwaarde, in dit voorbeeld al het verkeer van en naar host 10.1.10.20. Zet daarna packet trace zelf aan: zonder de regel met packet-trace wordt er niets vastgelegd. De optie fia-trace laat ook zien welke functies, zoals ACL en NAT, het pakket doorloopt.

```cisco change
debug platform condition ipv4 10.1.10.20/32 both
debug platform packet-trace packet 64 fia-trace
debug platform condition start
```

Stuur nu het testverkeer, bijvoorbeeld een ping vanaf de host. Stop daarna de opname:

```cisco change
debug platform condition stop
```

## Resultaat lezen

Vraag de samenvatting op en bekijk daarna één pakket in detail:

```cisco safe
show platform packet-trace summary
show platform packet-trace packet 0
```

De samenvatting toont per pakket de ingangs- en uitgangsinterface en de status, bijvoorbeeld FWD (doorgestuurd) of DROP (verworpen). Het detailoverzicht laat zien in welke stap een pakket is gestopt. Let bij een drop op de reden, want die wijst naar de oorzaak.

## Opruimen

Verwijder de voorwaarden en de trace-instellingen:

```cisco change
clear platform condition all
```

Controleer daarna dat er geen voorwaarde meer actief is:

```cisco safe
show platform conditions
```

## Veelgemaakte fouten

- **Geen filter**: zonder voorwaarde krijg je een overvloed aan pakketten en lukt het niet om het ene pakket te vinden.
- **Te grote buffer**: stel het aantal vastgelegde pakketten laag in. Een grote buffer vult het geheugen.
- **Vergeten op te ruimen**: undebug all is hier niet genoeg. Gebruik clear platform condition all.

## Controle achteraf

Controleer met show processes cpu sorted dat de CPU weer normaal is en met show platform conditions dat er geen voorwaarde meer actief is. Vergelijk de gevonden drop-reden met de ACL of de NAT-regel die je verdenkt.

---
id: cisco-conditional-debugging
title: Conditional debugging op Cisco IOS: debug beperken tot een interface of IP-adres
category: cisco
subcategory: troubleshooting
description: Filter debugs met debug condition en een ACL zodat alleen het relevante verkeer in de uitvoer verschijnt.
kind: troubleshooting
platform: Cisco IOS (ISR, ASR en Catalyst met IOS)
difficulty: gemiddeld
tech: [Cisco IOS, debug, debug condition, ACL]
tags: [debug, troubleshooting, filter, interface, logging]
wp: [B1-K3-W1, P2-K2-W1]
status: general
source: Cisco IOS | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gewone debug toont elk bericht dat het apparaat verwerkt. Op een apparaat met veel verkeer overspoelt dat de console en kan het de CPU belasten. Met debug condition beperk je de uitvoer tot één interface of VLAN. Met een ACL beperk je de packet-debugs tot één IP-adres. Zo zie je alleen wat voor het probleem telt.

## Voorbereiding

Schakel de logging naar de sessie in als je via SSH werkt. Zonder dit commando verschijnt er niets op je scherm:

```cisco change
terminal monitor
```

## ACL voor een IP-adres

Maak een extended ACL die het verkeer van en naar het IP-adres selecteert. Controleer eerst dat het nummer nog vrij is:

```cisco safe
show access-lists 101
```

```cisco change
configure terminal
access-list 101 permit ip host 10.1.10.20 any
access-list 101 permit ip any host 10.1.10.20
end
```

## Debug beperken en starten

Stel eerst de voorwaarde op de interface in en zet daarna de debug aan met de ACL als filter:

```cisco change
debug condition interface GigabitEthernet0/1
debug ip packet 101 detail
```

Gebruik debug ip packet nooit zonder ACL op een druk apparaat. Niet elke debug houdt rekening met debug condition, dus de ACL blijft nodig. Let ook op: debug ip packet toont alleen pakketten die de CPU zelf verwerkt. Verkeer dat via CEF of in hardware wordt doorgestuurd, zie je niet. Geen uitvoer betekent dus niet dat er geen verkeer is.

## Controleren welke debugs actief zijn

```cisco safe
show debugging
```

Deze opdracht laat zien welke debugs en voorwaarden nog aanstaan. Zolang deze uitvoer niet leeg is, draait er nog een debug.

## Uitzetten

Zet eerst alle debugs uit, verwijder daarna de voorwaarde en ruim de ACL op:

```cisco change
undebug all
no debug condition interface GigabitEthernet0/1
configure terminal
no access-list 101
end
```

## Veelgemaakte fouten

- **Voorwaarde vergeten**: een debug zonder condition of ACL geeft te veel uitvoer en verstopt het relevante bericht.
- **Te lang aan laten staan**: debugs op productieapparaten kosten CPU. Zet ze uit zodra je het antwoord hebt.
- **Verkeerde richting**: een ACL met alleen de bron matcht geen antwoordverkeer. Neem beide richtingen op.

## Controle achteraf

Controleer met show debugging dat er geen debug meer actief is. Bevestig dat de switch of router weer normaal reageert en dat het CPU-gebruik is gedaald met show processes cpu sorted.

---
id: cisco-obfl-onboard-failure-logging
title: Onboard Failure Logging (OBFL) op Cisco-apparaten uitlezen
category: cisco
subcategory: troubleshooting
description: Lees de hardwaregeschiedenis van een Cisco-apparaat, zoals temperatuur en herstarts, uit met de show logging onboard-commando's.
kind: reference
platform: Cisco IOS en IOS XE (platformafhankelijk)
difficulty: gemiddeld
tech: [Cisco IOS, OBFL, Onboard Failure Logging, Syslog]
tags: [obfl, hardware, temperatuur, herstart, logboek]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Cisco IOS | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onboard Failure Logging, kortweg OBFL, slaat op het apparaat zelf gebeurtenissen op die met de hardware te maken hebben, zoals temperatuur, spanning en herstarts. Die geschiedenis blijft in het apparaat bewaard, ook als de syslogserver niets heeft ontvangen. Dit is nuttig als een apparaat zonder duidelijke oorzaak uitvalt of steeds opnieuw opstart.

## Beschikbaarheid controleren

Niet elk platform ondersteunt OBFL op dezelfde manier. Gebruik het vraagteken om de beschikbare categorieën te zien:

```cisco safe
show logging onboard ?
```

Als het commando niet bestaat, valt het platform niet onder deze functie. Gebruik dan syslog en de show version-uitvoer.

## Gegevens opvragen

Bekijk de herstarts, de temperatuurlog en, waar ondersteund, de spanningslog:

```cisco safe
show logging onboard uptime detail
show logging onboard temperature
show logging onboard voltage
```

Op sommige platforms moet je eerst een switch, module of slot opgeven, op een Catalyst 9000 bijvoorbeeld:

```cisco safe
show logging onboard switch 1 uptime detail
```

De uptime-uitvoer toont herstarts met tijdstempels en de reden van de herstart. Korte tussenpozen tussen herstarts wijzen op een terugkerend probleem.

## Waarden interpreteren

Een temperatuur die vaak boven de waarde uit de datasheet van het model komt, wijst op een probleem met luchtstroom, stof of een ventilator. Vergelijk de waarden altijd met de specificatie van het eigen model. Een spanningsafwijking kan wijzen op een voeding die het begeeft.

## Veelgemaakte fouten

- **Alleen naar syslog kijken**: OBFL bevat hardwaregegevens die in syslog ontbreken.
- **Zonder referentie oordelen**: een temperatuur is pas hoog ten opzichte van de specificatie van het model.
- **Eenmalige meting**: één hoge waarde is weinig waard. Kijk naar het patroon over tijd.

## Controle achteraf

Noteer de belangrijkste waarden bij elke service-afspraak. Vergelijk na een ingreep, zoals het vervangen van een ventilator of voeding, de nieuwe uptime-records met de oude. Als de herstarts stoppen en de temperatuur binnen de specificatie blijft, is de oorzaak waarschijnlijk verholpen.

---
id: cisco-show-controllers-fysieke-laag
title: show controllers op Cisco: fysieke laag, kabeltype en DCE/DTE controleren
category: cisco
subcategory: troubleshooting
description: Lees met show controllers het kabeltype en de DCE- of DTE-rol van een interface wanneer laag 1-problemen spelen.
kind: troubleshooting
platform: Cisco IOS (ISR en vergelijkbare routers met seriële en Ethernet-interfaces)
difficulty: gemiddeld
tech: [Cisco IOS, show controllers, Seriële interface, DCE, DTE]
tags: [laag 1, kabel, dce dte, clock rate, fysieke laag]
wp: [B1-K1-W2, P2-K1-W1]
status: general
source: Cisco IOS | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een interface die down is of fouten telt, helpt show interfaces maar gedeeltelijk. Het commando show controllers toont de hardware van de interface: het kabeltype, of de kant DCE of DTE is en de tellers van de controller. Dit artikel laat zien welke velden je nodig hebt bij problemen op de fysieke laag.

## Seriële interface

Controleer eerst de hardware van de seriële interface:

```cisco safe
show controllers serial 0/0/0
```

Zoek in de uitvoer naar de regel met het kabeltype en de rol. Die staat bijvoorbeeld als DCE of DTE, gevolgd door de interfacestandaard. Een DCE-kant levert de kloksnelheid; de DTE-kant ontvangt die.

Controleer daarna de status van de interface:

```cisco safe
show interfaces serial 0/0/0
```

Op de DCE-kant moet een kloksnelheid zijn ingesteld. Bij een lijn van een provider levert de apparatuur van de provider meestal de klok en is jouw router DTE. In een testopstelling waarin twee routers direct met een seriële kabel zijn verbonden, stel je de klok zelf in op de DCE-kant:

```cisco change
configure terminal
interface serial 0/0/0
 clock rate 2000000
end
```

## Ethernet-interface

Welk commando werkt, hangt af van het platform. Op een router:

```cisco safe
show controllers GigabitEthernet0/1
show interfaces GigabitEthernet0/1
```

Op een Catalyst-switch:

```cisco safe
show controllers ethernet-controller GigabitEthernet0/1
show interfaces GigabitEthernet0/1 counters errors
```

De uitvoer verschilt per platform. Zoek naar foutentellers zoals CRC- en input errors. Die wijzen op een probleem met de kabel, de connector of een duplex-mismatch.

## Kabel en aansluiting

Ga niet uit van het kabeltype, maar controleer het fysiek. Bij koper zonder Auto-MDIX maakt het uit of je een rechte of een gekruiste kabel gebruikt. Vervang bij twijfel de kabel en controleer ook de andere kant. Bij glasvezel controleer je of zend- en ontvangstvezel goed zijn aangesloten en of de transceivers bij elkaar en bij het vezeltype passen.

## Veelgemaakte fouten

- **Geen klok op de DCE-kant**: de seriële verbinding komt dan niet op. Controleer met show controllers welke kant DCE is.
- **Verkeerd kabeltype**: een verkeerde kabel geeft vaak fouten zonder duidelijke melding.
- **Alleen naar het protocol kijken**: een interface die down is, kan op laag 1 liggen en niet op het routingprotocol.

## Controle achteraf

Controleer met show ip interface brief dat de interface up en up is. Lees daarna met show interfaces serial 0/0/0 de tellers opnieuw uit en bevestig dat de CRC- en input errors niet meer oplopen.

---
id: cisco-setup-modus-initial-dialog
title: Setup-modus en de initial configuration dialog op Cisco IOS
category: cisco
subcategory: beheer
description: Begrijp wanneer de setup-wizard start bij een lege configuratie en hoe je hem veilig overslaat of afbreekt.
kind: concept
platform: Cisco IOS (ISR, ASR en Catalyst met IOS)
difficulty: beginner
tech: [Cisco IOS, Setup-modus, startup-config, running-config]
tags: [setup, initiele configuratie, startup-config, opslaan, beheer]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Cisco IOS | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als een Cisco IOS-apparaat start zonder opgeslagen configuratie, begint het met de setup-modus. Die stelt een aantal basisvragen, zoals hostnaam en interfaces. Dit artikel legt uit wanneer de setup verschijnt, wat hij doet en hoe je hem overslaat of afbreekt zonder de configuratie te verliezen.

## Wanneer verschijnt de setup?

De setup start als er geen startup-configuratie is. Dat gebeurt bij een nieuw apparaat, na een fabrieksreset of na het wissen van de configuratie. Het bericht ziet er zo uit:

```text output
--- System Configuration Dialog ---

Would you like to enter the initial configuration dialog? [yes/no]:
```

## Wat de setup doet

Antwoord yes en je doorloopt de vragen van de dialoog. Aan het einde toont het apparaat de opgebouwde configuratie en kies je wat ermee gebeurt: weggooien en naar de CLI gaan, de setup opnieuw doorlopen, of de configuratie opslaan. Antwoord no op de eerste vraag en het apparaat start met een lege configuratie, zodat je zelf alles op de CLI instelt.

Je kunt de dialoog ook later opnieuw starten vanuit privileged EXEC-modus:

```cisco change
setup
```

## Overslaan en afbreken

Overslaan doe je door no te antwoorden op de eerste vraag. Zit je al in de dialoog, druk dan op Ctrl+C om te stoppen. De antwoorden die je in de dialoog hebt gegeven, worden dan niet toegepast. Configuratie die al actief was, blijft gewoon staan.

Instellingen die je daarna zelf op de CLI maakt, sla je op met:

```cisco change
copy running-config startup-config
```

Controleer of de configuratie klopt voordat je het apparaat herstart:

```cisco safe
show running-config
show startup-config
```

## Waarschuwing: write erase

Het commando write erase wist de startup-configuratie. Gebruik het alleen bewust, bijvoorbeeld bij het voorbereiden van een apparaat voor hergebruik. Op een apparaat dat je nog nodig hebt, verlies je hiermee de opgeslagen configuratie: na een herstart start het leeg op. Maak daarom eerst een kopie buiten het apparaat.

```cisco danger
write erase
```

## Veelgemaakte fouten

- **Verwachten dat afgebroken antwoorden bewaard zijn**: na Ctrl+C is er niets uit de dialoog toegepast.
- **Per ongeluk write erase**: controleer altijd of je de juiste sessie gebruikt voordat je dit commando invoert.
- **Verwarring over running en startup**: de running-configuratie is wat nu actief is, de startup-configuratie is wat bij herstart geladen wordt.

## Controle achteraf

Controleer met show startup-config dat de hostnaam, het management-IP-adres en de belangrijkste instellingen zijn opgeslagen. Als je de wijzigingen wilt testen, herstart het apparaat en controleer daarna of de configuratie terugkomt.

---
id: cisco-resilient-configuration-secure-boot
title: Resilient configuration op Cisco IOS: secure boot-image en secure boot-config
category: cisco
subcategory: beveiliging
description: Bescherm de image en een kopie van de configuratie zodat die niet door een ongeluk of sabotage verloren gaan.
kind: procedure
platform: Cisco IOS en IOS XE (platformafhankelijk)
difficulty: gevorderd
tech: [Cisco IOS, Resilient configuration, secure boot-image, secure boot-config]
tags: [resilient configuration, back-up, image, startup-config, sabotage]
wp: [B1-K3-W2, P2-K2-W1]
status: general
source: Cisco IOS | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met resilient configuration schermt Cisco IOS de actieve softwareimage af en bewaart het een beveiligde kopie van de configuratie. Beide zijn niet zichtbaar in de gewone bestandslijst, zodat een gebruiker die per ongeluk of met kwade bedoeling de flash wist, het apparaat niet volledig onbruikbaar maakt. Dit artikel laat zien hoe je de functie inschakelt en controleert.

## Voorwaarden

Controleer eerst of jouw platform en versie de functie ondersteunen. Gebruik het vraagteken om de opties te zien:

```cisco safe
show version
configure terminal
secure ?
end
```

Als boot-image en boot-config niet in de lijst staan, is de functie op dit apparaat niet beschikbaar.

## Inschakelen

secure boot-config legt de running-configuratie van dat moment vast. Zorg dus dat die klopt voordat je begint:

```cisco change
configure terminal
secure boot-image
secure boot-config
end
```

Controleer daarna de status:

```cisco safe
show secure bootset
```

De uitvoer laat zien of de image en de configuratie beveiligd zijn. Als een van beide ontbreekt, is de bescherming niet compleet. Uitschakelen kan alleen via de console.

## Bijwerken na wijzigingen

De beveiligde configuratie loopt niet automatisch mee met latere wijzigingen. Vernieuw haar daarom via de console:

```cisco change
configure terminal
no secure boot-config
secure boot-config
end
```

## Herstel

Zijn de bestanden gewist en start het apparaat in ROMMON, dan zoek je met dir de beveiligde image op en start je die met boot. Daarna schrijf je de beveiligde configuratie terug naar een bestand:

```cisco change
configure terminal
secure boot-config restore flash:hersteld.cfg
end
```

Bekijk dat bestand met more flash:hersteld.cfg en zet het daarna pas actief. De exacte stappen verschillen per platform, dus volg de documentatie van jouw versie en oefen het herstel op een testapparaat.

## Veelgemaakte fouten

- **Denken dat het een back-up op afstand is**: de kopie staat op hetzelfde apparaat. Bij een defect of een gestolen apparaat helpt die niet.
- **Geen externe kopie**: bewaar ook een kopie van de configuratie op een beveiligde server, volgens het beheerbeleid.
- **Vergeten bij een upgrade**: de bescherming blijft bij de oude image. Schakel secure boot-image via de console uit en na de upgrade opnieuw in.

## Controle achteraf

Controleer met show secure bootset dat de beveiligde onderdelen actief zijn. Noteer het resultaat in de beheerdocumentatie en maak een externe kopie van de configuratie met het back-upproces van je organisatie.

---
id: cisco-secure-boot-trust-anchor
title: Secure Boot en de Trust Anchor module op Cisco-apparaten
category: cisco
subcategory: beveiliging
description: Begrijp hoe Secure Boot en de Trust Anchor module ervoor zorgen dat een apparaat alleen ondertekende software start.
kind: concept
platform: Cisco IOS XE-apparaten met Trust Anchor module (platformafhankelijk)
difficulty: gevorderd
tech: [Cisco IOS XE, Secure Boot, Trust Anchor, hash-controle]
tags: [secure boot, trust anchor, ondertekening, opstartproces, hardware]
wp: [B1-K3-W1, P2-K2-W2]
status: general
source: Cisco IOS XE | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Secure Boot zorgt dat een apparaat alleen software start die de leverancier heeft ondertekend. De Trust Anchor module is een beveiligd onderdeel op de hardware dat die controle ondersteunt. Het vormt de vertrouwensbasis waarop het opstartproces steunt. Dit artikel legt uit hoe dat principe werkt en welke controles je zelf op de CLI kunt doen.

## Het principe

Bij het opstarten controleert elke stap de digitale handtekening van de volgende stap voordat die wordt uitgevoerd. De eerste code staat vast in de hardware en kan niet door software worden aangepast. Als een controle faalt, gaat het opstarten niet verder. Zo voorkom je dat aangepaste of vervalste software draait.

| Stap | Wat wordt gecontroleerd | Door wie |
| --- | --- | --- |
| 1 | Bootloader (ROMMON) | Onveranderbare code in de hardware |
| 2 | IOS XE-image | Bootloader |
| 3 | Start van het systeem | Alleen met een goedgekeurde image |

De Trust Anchor module is daarnaast een beveiligde chip die onder meer sleutels en de unieke apparaatidentiteit (SUDI) bewaart.

## Controleren op de CLI

De beschikbare commando's verschillen per platform en versie. Begin met de versie en de software-authenticiteit:

```cisco safe
show version
show software authenticity running
```

Als het commando op jouw platform bestaat, toont het of de draaiende software een geldige handtekening heeft.

## Hash van een image vergelijken

Naast de handtekening kun je de hash van een image bepalen. Vergelijk die met de hash die de leverancier op de downloadpagina publiceert:

```cisco safe
verify /sha512 flash:<image>
```

Let op: een hash-controle bewijst alleen dat het bestand gelijk is aan de bron. Het bewijst niet dat de hardware de image heeft gecontroleerd. Gebruik beide controles samen.

## Wat je niet moet doen

Schakel Secure Boot niet uit om een niet-ondertekende image te laden. Een apparaat dat de image weigert, los je op via de leverancier of via het beheerproces van je organisatie, niet door de controle te omzeilen.

## Veelgemaakte fouten

- **Hash en handtekening door elkaar halen**: een hash-controle is geen vervanging voor Secure Boot.
- **Image uit een onbekende bron**: download alleen van de officiële bron en controleer de hash.
- **Geen controle na upgrade**: controleer na elke upgrade of de draaiende software de verwachte versie en status heeft.

## Controle achteraf

Controleer na een upgrade dat show version de verwachte image toont en dat show software authenticity running geen waarschuwing geeft. Bewaar de hash van de gebruikte image in de beheerdocumentatie.

---
id: cisco-management-plane-protection
title: Management Plane Protection: beheerprotocollen beperken tot bepaalde interfaces
category: cisco
subcategory: beveiliging
description: Beperk met control-plane host via welke interface SSH en SNMP het apparaat mogen beheren.
kind: procedure
platform: Cisco IOS (ISR, ASR en routers met Management Plane Protection)
difficulty: gevorderd
tech: [Cisco IOS, Management Plane Protection, control-plane host, SSH, SNMP]
tags: [mpp, beheertoegang, control plane, ssh, snmp]
wp: [B1-K3-W2, P2-K2-W1]
status: general
source: Cisco IOS | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder Management Plane Protection accepteert een apparaat beheerverkeer, zoals SSH en SNMP, op elke interface waar een IP-adres aan hangt. Met control-plane host bepaal je via welke management-interface die protocollen binnenkomen. Dat verkleint het aanvalsoppervlak zonder het doorgaande verkeer te raken. MPP is geen firewall: het beperkt alleen het beheer van het apparaat.

## Voorbereiding

Zorg voor een console-aansluiting of een andere toegang die niet afhankelijk is van de wijziging. Een verkeerde regel kan je eigen SSH-sessie afsluiten. Sla de huidige configuratie op, bewaar de uitvoer van show running-config buiten het apparaat en plan als vangnet een herstart. Die zet de opgeslagen configuratie terug als je jezelf buitensluit. Doe dit in een onderhoudsvenster.

```cisco danger
copy running-config startup-config
reload in 10
```

## Configuratie

Stel de management-interface in en laat daarop alleen SSH en SNMP toe:

```cisco change
configure terminal
control-plane host
 management-interface GigabitEthernet0/0 allow ssh snmp
end
```

Vanaf nu weigeren alle andere interfaces de beheerprotocollen die MPP bewaakt, zoals SSH, Telnet, HTTP, HTTPS en SNMP. Op GigabitEthernet0/0 zelf worden alleen SSH en SNMP geaccepteerd.

## Controleren

Bekijk welke interface en protocollen zijn ingesteld:

```cisco safe
show management-interface
show running-config | section control-plane
```

Test daarna met een nieuwe sessie SSH naar het adres van de management-interface. Die moet werken. Test ook SSH via een andere interface. Die verbinding moet falen.

Werkt alles, annuleer dan de geplande herstart en sla de wijziging op:

```cisco change
reload cancel
write memory
```

## Veelgemaakte fouten

- **Eigen interface vergeten**: als je beheert via een interface die niet in de regel staat, verlies je de toegang. Neem alle beheerinterfaces op.
- **MPP als firewall zien**: het beperkt alleen het beheer van het apparaat, niet het verkeer dat erdoorheen gaat.
- **Zonder testsessie wijzigen**: houd een tweede sessie open tot de test slaagt.

## Controle achteraf

Controleer met show management-interface dat alleen de verwachte interface en protocollen zijn ingesteld en met show reload dat er geen herstart meer gepland staat. Test SSH en SNMP vanaf het beheernetwerk en vanaf een ander netwerk. Leg de toegestane interfaces vast in de beheerdocumentatie.

---
id: cisco-autosecure-hardening
title: AutoSecure op Cisco IOS: snelle hardening en de valkuilen
category: cisco
subcategory: beveiliging
description: Zet de AutoSecure-wizard veilig in en controleer daarna altijd wat hij heeft aangepast.
kind: procedure
platform: Cisco IOS (ISR en vergelijkbare routers)
difficulty: gemiddeld
tech: [Cisco IOS, AutoSecure, Hardening, auto secure]
tags: [hardening, auto secure, services, ssh, controle]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco IOS | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

AutoSecure is een interactieve wizard in Cisco IOS die een aantal beveiligingsinstellingen in één keer aanpast. Hij helpt bij het uitschakelen van services die je niet gebruikt en bij het aanscherpen van de loginbeveiliging en het beheer. De wizard is een snel startpunt, geen volledige hardening. De uitkomst nalopen is daarom het belangrijkste onderdeel van deze procedure.

## Voorbereiding

Sla de huidige configuratie op voordat je begint:

```cisco change
copy running-config startup-config
```

AutoSecure heeft geen eenvoudige ongedaan-knop. Bewaar daarom ook de uitvoer van show running-config buiten het apparaat. Dan kun je straks zien wat er is veranderd en het zo nodig terugzetten.

```cisco safe
show running-config
```

## Wizard starten

Start de volledige wizard vanuit privileged EXEC-modus:

```cisco change
auto secure full
```

De wizard stelt per onderdeel een vraag. Lees elke vraag rustig en beantwoord hem bewust. Als je een onderdeel niet nodig hebt, sla het dan over. Wie blind op Enter drukt, accepteert alle standaardwaarden. Aan het einde toont de wizard de nieuwe configuratie en vraagt hij of die moet worden toegepast. Lees die door voordat je yes antwoordt.

## Uitkomst nalopen

Bekijk na afloop welke services open staan en welke configuratie is toegevoegd:

```cisco safe
show auto secure config
show control-plane host open-ports
show running-config
```

Vergelijk de nieuwe configuratie met de bewaarde kopie. Let vooral op beheerprotocollen, logininstellingen en banners. Controleer ook of uitgeschakelde functies, zoals CDP, nergens nodig zijn, bijvoorbeeld voor IP-telefoons.

## Valkuilen

- **Ontoegankelijk apparaat**: de wizard kan beheerprotocollen of toegang aanpassen die je zelf nodig hebt. Houd een console-aansluiting klaar.
- **Blind accepteren**: de standaardantwoorden passen niet altijd bij jouw netwerk.
- **Vertrouwen op een volledige hardening**: de wizard dekt niet alles af. Controleer ook de ACL's, het beheer en de logging.

## Controle achteraf

Test voordat je opslaat of je met een nieuwe SSH-sessie en via de console kunt inloggen. Controleer dat show control-plane host open-ports alleen de services toont die je wilt. Sla pas daarna de definitieve configuratie op met:

```cisco change
write memory
```
