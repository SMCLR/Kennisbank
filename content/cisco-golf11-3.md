---
id: cisco-parser-view-role-based-cli
title: Role-based CLI op Cisco IOS met parser views
category: cisco
subcategory: beveiliging
description: Met parser views geef je een beheerder alleen de CLI-commando's die hij nodig heeft, fijnmaziger dan privilege levels.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, AAA, CLI, Beveiliging]
tags: [parser-view, enable-view, rechten, cli, beheer, least-privilege]
wp: [B1-K3-W1]
status: general
source: Cisco IOS XE Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een parser view aanmaken, koppelen aan een gebruiker en controleren. Met een parser view bepaal je per commando wat een beheerder mag uitvoeren, in plaats van een heel privilege level.

## Werking

Een parser view is een verzameling toegestane commando's. De root view geeft toegang tot alles wat privilege 15 mag. Views vragen dat `aaa new-model` aanstaat en dat er een `enable secret` is ingesteld. Alleen vanuit de root view maak of wijzig je views. Met `enable view` ga je naar de root view en met `enable view <naam>` naar een andere view.

## Configuratie

Let op: `aaa new-model` verandert hoe het inloggen op console en vty-lijnen werkt. Maak eerst een lokale gebruiker met privilege 15 aan, houd een console-sessie open en test een tweede login voordat je afsluit.

```text
configure terminal
username beheerder privilege 15 secret <wachtwoord>
enable secret <wachtwoord>
aaa new-model
aaa authentication login default local
aaa authorization exec default local
end
enable view
configure terminal
parser view HELPDESK
 secret <wachtwoord>
 commands exec include show ip interface brief
 commands exec include show interfaces status
 commands exec include show logging
 commands exec include show parser view
 commands exec include ping
 exit
username helpdesk view HELPDESK secret <wachtwoord>
end
```

Het `secret` van de view staat los van het wachtwoord van de gebruiker. Door `aaa authorization exec` komt `helpdesk` na het inloggen direct in de view terecht. Gebruik overal een eigen waarde en neem geen echte wachtwoorden op in een configuratie die je deelt.

Let op: `commands exec include all show` geeft alle show-commando's, inclusief `show running-config`. Daarmee omzeil je de beperking, dus gebruik dit alleen als je dat bewust wilt.

## Gebruik in de praktijk

Na het inloggen als `helpdesk` voer je het volgende uit:

```text
show parser view
show ip interface brief
show running-config
```

Het eerste commando toont de huidige view. Het laatste commando moet worden geweigerd, omdat het niet in de view staat. Een beheerder met een gewone sessie kan de view ook testen met `enable view HELPDESK`.

## Veelvoorkomende fouten

- **Geen `aaa new-model` of enable secret:** Je kunt dan de root view niet openen en geen views aanmaken.
- **Te ruime include-regels:** Een `include all` op een show-commando of op configuratiemodus geeft meer rechten dan bedoeld.
- **Commando's die niet bestaan in je versie:** Controleer met `?` in de view of het commando beschikbaar is voordat je het in de view opneemt.
- **Geen exec-autorisatie ingesteld:** De koppeling tussen gebruiker en view wordt dan niet toegepast bij het inloggen.

## Controle achteraf

```text
enable view
show running-config | section parser view
show parser view all
```

Log daarna in als de helpdesk-gebruiker en controleer dat de toegestane commando's werken en dat `show running-config` wordt geweigerd.
---
id: cisco-login-block-for-brute-force
title: Brute-force-aanvallen op Cisco-beheer tegengaan met login block-for en quiet-mode
category: cisco
subcategory: beveiliging
description: Beschrijft hoe je inlogpogingen op een Cisco-apparaat beperkt, een uitzonderingslijst instelt en geblokkeerde pogingen controleert.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, SSH, Telnet, Beveiliging, Logging]
tags: [brute-force, login-block, quiet-mode, access-list, beheer, logging]
wp: [B1-K3-W2]
status: general
source: Cisco IOS Security Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je beperkt het aantal mislukte inlogpogingen via Telnet en SSH, zodat een brute-force-aanval niet onbeperkt kan doorgaan. Je zet ook een uitzonderingslijst op, zodat beheerders hun toegang houden, en je controleert de geblokkeerde pogingen.

## Werking

Met `login block-for` schakel je het apparaat na een aantal mislukte pogingen binnen een tijdvenster in quiet-mode. Gedurende de blokkade worden nieuwe inlogpogingen via Telnet, SSH en HTTP geweigerd, behalve van adressen op de uitzonderingslijst die je met `login quiet-mode access-class` koppelt. De console blijft bruikbaar.

## Configuratie

```text
configure terminal
ip access-list standard BEHEER-UITZONDERING
 permit 10.10.10.0 0.0.0.255
!
login block-for 120 attempts 3 within 60
login quiet-mode access-class BEHEER-UITZONDERING
login on-failure log
end
```

In dit voorbeeld worden na drie mislukte pogingen binnen zestig seconden nieuwe logins 120 seconden geblokkeerd. Alleen het beheernetwerk 10.10.10.0/24 mag dan nog inloggen.

Let op: een te strakke blokkade of een uitzonderingslijst die niet klopt, sluit ook beheerders buiten. Zorg voordat je dit instelt voor console-toegang en controleer het beheeradres.

## Veelvoorkomende fouten

- **Het beheeradres staat niet op de uitzonderingslijst:** Een beheerder op een ander subnet wordt tijdens een aanval buitengesloten.
- **Een te ruime ACL:** Een `permit any` in de uitzonderingslijst maakt de blokkade zinloos.
- **Geen logging ingeschakeld:** Zonder `login on-failure log` zie je mislukte pogingen niet terug in de logs.
- **Alleen de blokkade instellen:** Een blokkade zonder monitoring laat niet zien of er echt een aanval plaatsvindt.

## Controle achteraf

```text
show login
show login failures
show logging | include SEC_LOGIN
```

Controleer met `show login` of de blokkade en de uitzonderingslijst zijn ingesteld. Probeer vanaf een niet-toegestaan adres enkele keren een verkeerd wachtwoord en controleer of de mislukte pogingen in `show login failures` en in de logs verschijnen.
---
id: cisco-loopback-interfaces-toepassingen
title: Loopback-interfaces op Cisco: aanmaken en toepassen voor router-ID, beheer en bronadres
category: cisco
subcategory: routing
description: Legt uit waarom een loopback altijd up blijft en waarvoor je die gebruikt in routing, beheer en monitoring.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: beginner
tech: [Cisco IOS, Routing, OSPF, SSH, NTP]
tags: [loopback, router-id, source-interface, beheer, routing, monitoring]
wp: [B1-K2-W1]
status: general
source: Cisco IOS Interface and Hardware Component Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een loopback-interface aanmaken en gebruiken als stabiel router-ID, als beheeradres en als bronadres voor logging en tijdsynchronisatie.

## Waarom een loopback

Een fysieke interface gaat omlaag zodra de kabel eruit gaat of het linkje wegvalt. Een loopback-interface is virtueel en blijft up zolang het apparaat draait. Een loopback-adres is daardoor bereikbaar via elk pad in het netwerk, zolang de routing het adres kent.

## Aanmaken

```text
configure terminal
interface Loopback0
 description Router-ID en beheer
 ip address 10.255.0.1 255.255.255.255
end
```

Gebruik een /32-masker voor een loopback die je als router-ID of beheeradres gebruikt. Zo kies je precies één adres.

## Toepassen

Gebruik het loopback-adres als OSPF-router-ID en adverteer het in OSPF (hier in area 0):

```text
configure terminal
router ospf 1
 router-id 10.255.0.1
 exit
interface Loopback0
 ip ospf 1 area 0
end
```

Laat verkeer dat het apparaat zelf start vanaf de loopback vertrekken:

```text
configure terminal
ip ssh source-interface Loopback0
logging source-interface Loopback0
ntp source Loopback0
end
```

Zo blijft het bronadres hetzelfde, ook als een fysieke uplink uitvalt. `ip ssh source-interface` geldt alleen voor SSH-sessies die het apparaat zelf opzet. Inkomend beheer richt je op het loopback-adres: dat blijft bereikbaar zolang er een redundant pad is.

## Veelvoorkomende fouten

- **Een verkeerd masker:** Een loopback met /24 in plaats van /32 kan conflicteren met andere routes.
- **Het loopback-adres niet adverteren:** Zonder routingvermelding is het adres voor andere apparaten niet bereikbaar.
- **Router-ID wijzigen tijdens bedrijf:** Als OSPF al buren heeft, wordt een nieuw router-ID pas actief na `clear ip ospf process`. Dat verbreekt tijdelijk alle OSPF-buurrelaties, dus doe dit in een onderhoudsvenster.
- **Geen source-interface instellen:** Syslog en NTP gebruiken dan het adres van de uitgaande interface, dat per route kan verschillen.

## Controle achteraf

```text
show ip interface brief Loopback0
show ip protocols
show ip ospf neighbor
```

Controleer dat de loopback op `up/up` staat en dat `show ip protocols` het juiste router-ID toont. Voer `show ip ospf neighbor` uit op een buurapparaat: daar moet 10.255.0.1 als Neighbor ID staan. Een ping vanaf een ander apparaat naar 10.255.0.1 bevestigt dat de route werkt.
---
id: cisco-load-interval-interfacebelasting
title: Interfacebelasting meten op Cisco: load-interval, txload, rxload en clear counters
category: cisco
subcategory: troubleshooting
description: Toont hoe je de bezetting van een link nauwkeuriger meet door het meetinterval aan te passen en tellers te resetten.
kind: command
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Interfaces, Monitoring, Troubleshooting]
tags: [load-interval, txload, rxload, clear-counters, bandbreedte, monitoring]
wp: [B1-K2-W2]
status: general
source: Cisco IOS Interface and Hardware Component Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je meet de bezetting van een interface nauwkeuriger door het meetinterval te verkorten met `load-interval`. Daarnaast leer je de tellers te resetten met `clear counters`, zodat je ziet welke fouten en pakketten er tijdens je meting bijkomen.

## Waarom de standaardmeting afwijkt

Cisco berekent de snelheid op een interface als een gewogen gemiddelde, standaard over 5 minuten. Een korte piek verdwijnt dan in dat gemiddelde. Met `load-interval` verkort je dat venster, zodat `txload` en `rxload` sneller reageren op veranderend verkeer.

## Configuratie

```text
configure terminal
interface GigabitEthernet1/0/1
 load-interval 30
end
```

De toegestane waarden hangen af van het platform. Controleer ze op de interface met `load-interval ?` voordat je een waarde kiest.

## Tellers resetten en meten

```text
clear counters GigabitEthernet1/0/1
show interfaces GigabitEthernet1/0/1 | include rate|load
```

`clear counters` vraagt om een bevestiging en zet de pakket-, byte- en fouttellers van die interface op nul. De configuratie verandert niet en het verkeer wordt niet onderbroken. De gemiddelde snelheid, `txload` en `rxload` worden er niet door gereset: wacht daarvoor een paar meetintervallen. Noteer eerst de oude tellers als je die nog nodig hebt.

In de uitvoer zie je de snelheid en de belasting. De labels passen zich aan het ingestelde interval aan, bijvoorbeeld `30 second input rate`. De belasting staat als breuk op een schaal van 255. Een waarde van `128/255` is dus ongeveer de helft van de bandbreedte.

## Veelvoorkomende fouten

- **De bandbreedte is verkeerd ingesteld:** De belasting wordt berekend op basis van de ingestelde `bandwidth`. Een verkeerde waarde geeft een verkeerd percentage.
- **Verkeerde interface gemeten:** De meting van een port-channel zegt niets over de verdeling over de leden. Controleer ook de fysieke interfaces.
- **Tellers niet gereset:** Oude fouten in de tellers lijken dan op een actueel probleem.
- **Conclusie trekken uit één meting:** Herhaal de meting op meerdere momenten, bijvoorbeeld in de piekuren.

## Controle achteraf

```text
show interfaces GigabitEthernet1/0/1 | include BW|rate|load
```

Controleer of de labels het nieuwe interval tonen. Herhaal het commando na een minuut en vergelijk de `txload` en `rxload` met het verkeer dat je verwacht.
---
id: cisco-iosxe-webui-https
title: De IOS XE WebUI gebruiken en beveiligen met ip http secure-server
category: cisco
subcategory: beheer en hardware
description: Beschrijft hoe je de webinterface van IOS XE veilig inschakelt via HTTPS met lokale of AAA-authenticatie.
kind: procedure
platform: Cisco IOS XE
difficulty: gemiddeld
tech: [Cisco IOS XE, HTTPS, AAA, PKI, Beheer]
tags: [webui, https, secure-server, aaa, beheer, trustpoint]
wp: [B1-K1-W2]
status: general
source: Cisco IOS XE Configuration Guide, Web UI | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je schakelt de webinterface van IOS XE in via HTTPS, koppelt de inlog aan lokale gebruikers of aan AAA en schakelt de onbeveiligde HTTP-toegang uit.

## Voorbereiding

Voor volledige toegang tot de WebUI heb je een gebruiker met privilege 15 nodig. Bij het inschakelen van de HTTPS-server maakt het apparaat zelf een zelfondertekend certificaat aan als er nog geen is. Wil je een eigen certificaat gebruiken, koppel dan een trustpoint met `ip http secure-trustpoint <naam>`.

## Configuratie met lokale authenticatie

```text
configure terminal
username beheerder privilege 15 secret <wachtwoord>
ip http authentication local
ip http secure-server
ip http timeout-policy idle 60 life 86400 requests 10000
no ip http server
end
```

Met `no ip http server` sluit je de onbeveiligde HTTP-poort. Alleen de HTTPS-server blijft over.

## Configuratie met AAA

```text
configure terminal
aaa new-model
aaa authentication login WEBUI-AAA local
aaa authorization exec WEBUI-EXEC local
ip http authentication aaa login-authentication WEBUI-AAA
ip http authentication aaa exec-authorization WEBUI-EXEC
ip http secure-server
no ip http server
end
```

Let op: `aaa new-model` verandert hoe alle inlogmethoden op het apparaat werken. Controleer eerst je bestaande telnet-, SSH- en console-authenticatie, zodat je jezelf niet buitensluit. Test de login op een tweede sessie voordat je de oude sessie sluit.

## Veelvoorkomende fouten

- **Verkeerd certificaat:** Zonder `ip http secure-trustpoint` gebruikt de server mogelijk een ander certificaat dan je verwacht.
- **Een gebruiker zonder privilege 15:** Na inloggen ontbreken rechten voor de meeste menu's.
- **HTTP blijft open:** Vergeten `no ip http server` laat onversleutelde toegang open.
- **Geen lokale terugval:** Gebruik je een externe AAA-server, zet dan `local` als tweede methode in de lijst. Anders kan niemand inloggen als de server onbereikbaar is.

## Controle achteraf

```text
show ip http server status
show ip http server secure status
```

Open daarna in een browser `https://<ip-adres-van-het-apparaat>` en log in met het account. Op poort 80 mag niets meer reageren.
---
id: cisco-crypto-pki-trustpoint-certificaat
title: Certificaten op Cisco IOS: crypto pki trustpoint, self-signed en CA-ondertekend
category: cisco
subcategory: beveiliging
description: Legt uit hoe een Cisco-apparaat een certificaat krijgt voor HTTPS of VPN en hoe je het controleert en vernieuwt.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, PKI, RSA, HTTPS, VPN]
tags: [pki, trustpoint, certificaat, self-signed, ca, rsa]
wp: [B1-K3-W2]
status: general
source: Cisco IOS Security Configuration Guide, Public Key Infrastructure | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een trustpoint aanmaken, een zelfondertekend certificaat aanvragen en een certificaat van een certificaatautoriteit (CA) koppelen. Daarna controleer je of het certificaat geldig is en wat je bij vernieuwing doet.

## Werking

Een trustpoint is de configuratie die een certificaat, een sleutelpaar en de CA-keten bij elkaar houdt. Het apparaat heeft een RSA-sleutelpaar nodig. Bij een zelfondertekend certificaat ondertekent het apparaat zijn eigen certificaat. Bij een CA-certificaat stuurt het apparaat een aanvraag naar een CA, die het certificaat ondertekent.

## Zelfondertekend certificaat

```text
configure terminal
crypto key generate rsa general-keys label TP-KEY modulus 2048
crypto pki trustpoint TP-SELF
 enrollment selfsigned
 subject-name CN=SW-DIST-01.example.local
 rsakeypair TP-KEY
 revocation-check none
 exit
crypto pki enroll TP-SELF
end
```

Het apparaat stelt een paar vragen, onder andere of het serienummer en een IP-adres in de naam moeten komen en of het certificaat gemaakt moet worden. Lees elke vraag voordat je antwoordt.

Het certificaat wordt pas gebruikt door een dienst waaraan je het trustpoint koppelt. Voor de HTTPS-server doe je dat zo:

```text
configure terminal
ip http secure-trustpoint TP-SELF
no ip http secure-server
ip http secure-server
end
```

## CA-ondertekend certificaat

Zorg eerst voor een juiste klok (bij voorkeur via NTP), anders kan een certificaat als ongeldig worden gezien.

```text
configure terminal
crypto pki trustpoint TP-CA
 enrollment url http://ca.example.local:80
 subject-name CN=SW-DIST-01.example.local
 rsakeypair TP-KEY
 revocation-check crl
 exit
crypto pki authenticate TP-CA
crypto pki enroll TP-CA
end
```

Met `crypto pki authenticate` haal je het CA-certificaat op en controleer je de vingerafdruk voordat je het accepteert. Controleer die vingerafdruk met de beheerder van de CA.

Let op: het volgende commando verwijdert de RSA-sleutels. Een certificaat dat op die sleutel is gebaseerd, werkt daarna niet meer. Voer het alleen uit als je zeker weet dat je de sleutel niet meer nodig hebt.

```text
configure terminal
crypto key zeroize rsa TP-KEY
end
```

## Veelvoorkomende fouten

- **Een te korte of verkeerde sleutel:** Een modulus die niet past bij de vereisten van de dienst geeft problemen bij de handshake.
- **Naam in het certificaat klopt niet:** De CN moet overeenkomen met de naam waarmee clients het apparaat aanspreken.
- **Verlopen certificaat:** Een verlopen certificaat leidt tot waarschuwingen in de browser en tot mislukte VPN-verbindingen.
- **Trustpoint niet gekoppeld:** Een HTTPS-server of VPN die naar een ander trustpoint verwijst, gebruikt een ander certificaat.

## Controle achteraf

```text
show crypto pki trustpoints
show crypto pki certificates TP-SELF
show crypto key mypubkey rsa
```

Controleer de geldigheidsdatum in de uitvoer. Vernieuw het certificaat voordat het verloopt door de enroll-stappen te herhalen.
---
id: cisco-guest-shell-python-iosxe
title: Guest Shell op IOS XE: Python-scripts direct op de switch draaien
category: cisco
subcategory: automatisering
description: Laat zien hoe je de Linux-container van IOS XE activeert en eenvoudige Python-scripts met de CLI laat samenwerken.
kind: script
platform: Cisco IOS XE met IOx
difficulty: gevorderd
tech: [Cisco IOS XE, Python, Guest Shell, IOx, Linux]
tags: [guest-shell, python, iox, automatisering, cli-module, script]
wp: [P2-K1-W1]
status: general
source: Cisco IOS XE Programmability Configuration Guide, Guest Shell | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je activeert de Guest Shell op IOS XE, controleert of de Python-omgeving werkt en laat een Python-script de CLI van het apparaat aanroepen. Zo kun je controles automatiseren zonder een externe server.

## Werking

De Guest Shell is een Linux-container die op IOS XE draait naast de besturingssoftware. Op het apparaat moet eerst IOx zijn ingeschakeld. Binnen de container draait Python, en met de module `cli` stuur je show-commando's naar de CLI.

## Activeren

```text
configure terminal
iox
end
show iox-service
guestshell enable
```

Het starten van IOx kan enkele minuten duren. Voer `guestshell enable` pas uit als `show iox-service` aangeeft dat de diensten draaien. Controleer daarna met `show app-hosting list` of de status `RUNNING` is.

## Python testen

```text
guestshell run python3 --version
guestshell run python3 -c "from cli import cli; print(cli('show version'))"
```

Het tweede commando laat zien dat het script de CLI kan aanroepen. Gebruik de functie `cli()` alleen voor show-commando's. Schrijf geen configuratiecommando's zonder controle.

## Eenvoudig script

Het volgende script leest de interfacestatus uit en toont die. Zet het als `interfaces.py` in `flash:guest-share/`. In de Guest Shell is die map bereikbaar als `/flash/guest-share/`.

```python
from cli import cli

uitvoer = cli("show ip interface brief")
for regel in uitvoer.splitlines():
    print(regel)
```

Voer het daarna uit:

```text
guestshell run python3 /flash/guest-share/interfaces.py
```

## Veelvoorkomende fouten

- **IOx vergeten in te schakelen:** Zonder IOx start de Guest Shell niet.
- **Geen geheugen of schijfruimte:** Controleer de beschikbare resources met `show app-hosting resource`.
- **Configuratie schrijven met een script:** Een fout in een script kan de switch in een onbedoelde staat zetten. Begin met read-only commando's.
- **Pad van het script niet gevonden:** Controleer de bestandsnaam en de locatie in de Guest Shell voordat je het script start.

## Controle achteraf

```text
show app-hosting list
guestshell run python3 -c "print('ok')"
```

De status moet `RUNNING` zijn en het testcommando moet `ok` tonen. Daarmee weet je dat de container en Python werken.
---
id: cisco-iosxe-netconf-restconf-inschakelen
title: NETCONF en RESTCONF inschakelen en testen op Cisco IOS XE
category: cisco
subcategory: automatisering
description: Beschrijft de concrete configuratie en eerste tests van netconf-yang en restconf op een IOS XE-apparaat.
kind: procedure
platform: Cisco IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, NETCONF, RESTCONF, YANG, HTTPS, SSH]
tags: [netconf, restconf, yang, api, automatisering, test]
wp: [P2-K2-W1]
status: general
source: Cisco IOS XE Programmability Configuration Guide, NETCONF and RESTCONF | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je schakelt NETCONF en RESTCONF in op een IOS XE-apparaat en test beide met een eenvoudige opvraag. Zo weet je of een automatiseringstool het apparaat kan bereiken voordat je er configuratie mee stuurt.

## Werking

NETCONF gebruikt SSH als transport en YANG-modellen als gegevensstructuur. RESTCONF gebruikt HTTPS en dezelfde YANG-modellen, maar via REST-aanroepen. Beide vragen een gebruiker met voldoende rechten (privilege 15) en het apparaat moet de modellen kunnen laden.

## Inschakelen

```text
configure terminal
username automatisering privilege 15 secret <wachtwoord>
ip ssh version 2
ip http secure-server
ip http authentication local
netconf-yang
restconf
end
```

RESTCONF draait op de HTTPS-server van het apparaat en SSH vraagt een RSA-sleutelpaar. Staat `aaa new-model` aan, dan moeten ook `aaa authentication login default` en `aaa authorization exec default` zijn ingesteld, bijvoorbeeld met `local`. Controleer de status met:

```text
show netconf-yang status
show platform software yang-management process
```

## Eerste test

Test NETCONF over SSH op poort 830. Vervang het adres en de gebruiker door je eigen waarden:

```bash
ssh -p 830 automatisering@10.0.0.1 -s netconf
```

Bij succes stuurt het apparaat een XML-bericht `hello` met de ondersteunde mogelijkheden. Sluit de sessie met Ctrl+C.

Vraag met RESTCONF de interfacelijst op; curl vraagt zelf om het wachtwoord. Het argument `-k` slaat de certificaatcontrole over en is alleen geschikt voor een lab met een zelfondertekend certificaat:

```bash
curl -k -u automatisering -H "Accept: application/yang-data+json" https://10.0.0.1/restconf/data/ietf-interfaces:interfaces
```

Een juist antwoord is een JSON-document met de interfaces van het apparaat.

## Veelvoorkomende fouten

- **Geen privilege 15:** De sessie wordt geweigerd of geeft lege antwoorden.
- **HTTPS-server uitgeschakeld:** RESTCONF reageert dan niet, terwijl NETCONF nog wel werkt.
- **Geen accept-header:** Zonder `application/yang-data+json` kun je XML terugkrijgen in plaats van JSON.
- **Certificaatcontrole uitgeschakeld in productie:** Gebruik `-k` alleen in een lab.

## Controle achteraf

```text
show netconf-yang status
show ip http server secure status
```

Controleer dat beide diensten draaien en dat de testaanroepen een antwoord geven van het apparaat.
---
id: cisco-pnp-ztp-zero-touch
title: Cisco Plug and Play en ZTP: nieuwe switches automatisch laten configureren
category: cisco
subcategory: automatisering
description: Legt uit hoe een fabrieksnieuw Cisco-apparaat via DHCP-opties en een server automatisch zijn configuratie ophaalt.
kind: concept
platform: Cisco IOS XE
difficulty: gevorderd
tech: [Cisco IOS XE, DHCP, DNS, Plug and Play, ZTP]
tags: [zero-touch, pnp, ztp, dhcp, provisioning, automatisering]
wp: [P2-K2-W2]
status: general
source: Cisco Plug and Play and Zero Touch Provisioning documentation | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt hoe een nieuw Cisco-apparaat zonder handmatige configuratie zijn instellingen ophaalt. Je leert welke netwerkdiensten daarvoor nodig zijn en hoe je de aansluiting controleert.

## Werking

Bij een fabrieksnieuw apparaat start de Plug and Play-functie (PnP) als er geen configuratie is. Het apparaat vraagt via DHCP een adres aan. Het zoekt daarna een PnP-server, bijvoorbeeld Cisco Catalyst Center, via DHCP-optie 43 of via de DNS-naam `pnpserver` binnen het uitgedeelde domein. De server stuurt de juiste configuratie of het juiste image. IOS XE kent daarnaast Zero Touch Provisioning (ZTP): het apparaat haalt dan via DHCP-optie 67 (eventueel met optie 150) een Python-script op en voert dat uit in de Guest Shell.

## Benodigde diensten

| Dienst | Rol bij ZTP |
| :--- | :--- |
| DHCP | Geeft een adres en de informatie om de PnP-server te vinden |
| DNS | Kan een naam als pnpserver oplossen naar het serveradres |
| Provisioning-server | Levert de configuratie of het image |
| Bereikbaarheid | De poorten en het verkeer naar de server moeten open zijn |

## Voorbeeld van de DHCP-scope

Op een router die als DHCP-server werkt, maak je een pool voor het beheernetwerk. Optie 43 wijst hier naar een PnP-server op 10.20.0.20 via HTTP op poort 80. Pas het adres en de domeinnaam aan je omgeving aan en controleer de opbouw van de optie in de documentatie van je PnP-server.

```text
configure terminal
ip dhcp excluded-address 10.20.0.1 10.20.0.20
ip dhcp pool BEHEER-ZTP
 network 10.20.0.0 255.255.255.0
 default-router 10.20.0.1
 dns-server 10.20.0.10
 domain-name example.local
 option 43 ascii "5A1N;B2;K4;I10.20.0.20;J80"
end
```

## Veelvoorkomende fouten

- **DNS-naam niet opgelost:** Het apparaat kan de PnP-server niet vinden en blijft wachten.
- **Verkeerd VLAN op de poort:** Een nieuwe switch vraagt standaard een adres aan in VLAN 1. Zonder bereikbare DHCP-server in dat netwerk krijgt hij geen adres.
- **Invoer op de console:** Typen op de console tijdens het opstarten kan het automatische proces afbreken.
- **Eerdere configuratie aanwezig:** Een apparaat met een bestaande configuratie start het ZTP-proces niet automatisch.
- **Ontbrekende firewallregel:** Het verkeer naar de provisioning-server wordt geblokkeerd.

## Controle achteraf

Controleer op de DHCP-server welke adressen zijn uitgegeven:

```text
show ip dhcp binding
```

Op het nieuwe apparaat controleer je het verkregen adres, de status van PnP en de softwareversie. Doe dit bij voorkeur op afstand of nadat het proces klaar is:

```text
show ip interface brief
show pnp summary
show version
```

Het apparaat moet een adres uit de beheerscope hebben en in de PnP-server als geconfigureerd staan.
---
id: cisco-pyats-genie-show-parsen
title: Cisco pyATS en Genie: show-uitvoer parsen en netwerkstatus vergelijken
category: cisco
subcategory: automatisering
description: Toont hoe je met pyATS show-commando's als gestructureerde data uitleest en een voor- en na-snapshot vergelijkt.
kind: script
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Python, pyATS, Genie, SSH, Cisco IOS XE]
tags: [pyats, genie, parsing, snapshot, diff, automatisering]
wp: [P2-K2-W2]
status: general
source: Cisco pyATS documentation | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert show-uitvoer van een apparaat als gestructureerde data uitlezen met pyATS en Genie. Daarna maak je een voor- en na-snapshot en vergelijk je de verschillen na een wijziging.

## Installatie

pyATS draait op Linux, macOS en WSL, niet rechtstreeks op Windows.

```bash
python3 -m venv pyats-env
source pyats-env/bin/activate
pip install "pyats[full]"
```

Controleer daarna de installatie met `pyats version check`. Gebruik een virtuele omgeving, zodat de pakketten niet in het systeem terechtkomen.

## Testbed

Beschrijf het apparaat in een bestand `testbed.yaml`. De apparaatnaam moet gelijk zijn aan de hostname. Het wachtwoord komt uit een omgevingsvariabele, zodat het niet in het bestand staat:

```yaml
testbed:
  name: lab
devices:
  SW-DIST-01:
    os: iosxe
    type: switch
    connections:
      cli:
        protocol: ssh
        ip: 10.0.0.2
    credentials:
      default:
        username: automatisering
        password: "%ENV{LAB_WACHTWOORD}"
```

Zet de variabele in dezelfde shell voordat je het script start:

```bash
read -rs LAB_WACHTWOORD && export LAB_WACHTWOORD
```

## Parsen en vergelijken

Het volgende script maakt een snapshot voor en na een wijziging. Het voert alleen show-commando's uit. Met `init_config_commands=[]` voorkom je dat pyATS bij het verbinden zelf configuratieregels op het apparaat zet:

```python
from genie.testbed import load
from genie.utils.diff import Diff

testbed = load("testbed.yaml")
switch = testbed.devices["SW-DIST-01"]
switch.connect(log_stdout=False, init_config_commands=[])

voor = switch.parse("show ip interface brief")
input("Voer de wijziging uit en druk op Enter... ")
na = switch.parse("show ip interface brief")

verschil = Diff(voor, na)
verschil.findDiff()
print(verschil)
switch.disconnect()
```

De parser zet de uitvoer om in een dictionary. Dat maakt het vergelijken van interfacestatussen betrouwbaar, omdat je niet op spaties en uitlijning hoeft te letten.

## Veelvoorkomende fouten

- **Testbed-bestand niet gevonden:** Start het script vanuit de map met `testbed.yaml`, of geef in het script het volledige pad op.
- **Parser ondersteunt het commando niet:** Controleer het platform en de versie van het Genie-pakket.
- **Wachtwoord in het bestand:** Zet een echt wachtwoord niet in een gedeeld testbed. Gebruik een omgevingsvariabele of een beveiligde kluis.
- **Wijziging zonder snapshot:** Maak het voor-snapshot vóór de wijziging, niet erna.

## Controle achteraf

Controleer of het verschil alleen de verwachte interfaces toont. Een onverwachte wijziging in een andere interface wijst op een fout in de uitgevoerde stap. Neem de uitvoer van het verschil op in je wijzigingsverslag.
