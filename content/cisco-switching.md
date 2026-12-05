---
id: cisco-cli-modi-navigatie
title: Cisco IOS CLI: modi, navigatie en hulpfuncties
category: cisco
subcategory: Basis
description: Hoe je door de Cisco IOS-opdrachtregel navigeert: user EXEC, privileged EXEC, global configuration en interface-modus, plus help, afkortingen, filters met pipe en foutmeldingen.
kind: reference
platform: Cisco IOS en IOS XE (Catalyst-switches); details per versie kunnen verschillen
version: Basisgedrag van de IOS-CLI; platformafhankelijke uitzonderingen staan bij de opdrachten
difficulty: beginner
tech: [Cisco IOS, CLI]
tags: [cisco, ios, cli, user exec, privileged exec, enable, configure terminal, global configuration, interface mode, prompt, question mark, help, tab, pipe, include, section, begin, do, end, exit, console, opdrachtregel, command line]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-ios-switch-basis, cisco-show-commando-overzicht-switch, cisco-configuratie-opslaan-back-uppen, vlan-trunking-cisco-ios]
rights: Voor user EXEC geen enable-wachtwoord; voor privileged EXEC en configuratie is enable nodig
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12); exacte syntaxis per platform en IOS-versie controleren
---

## Doel

De Cisco IOS-opdrachtregel is opgebouwd uit modi. Elke modus heeft een eigen prompt en laat andere opdrachten toe. Wie de modi herkent aan de prompt weet direct waar hij is en waarom een opdracht niet werkt.

## De belangrijkste modi

| Prompt | Modus | Wat kun je? | Hoe kom je er? |
|---|---|---|---|
| `Switch>` | User EXEC | Beperkte, vooral lezende opdrachten (`ping`, `show` in beperkte vorm) | Standaard na inloggen |
| `Switch#` | Privileged EXEC | Alle `show`-opdrachten, opslaan, herladen, debug | `enable` |
| `Switch(config)#` | Global configuration | Instellingen die het hele apparaat betreffen | `configure terminal` |
| `Switch(config-if)#` | Interface configuration | Instellingen van een poort of SVI | `interface GigabitEthernet0/1` |
| `Switch(config-if-range)#` | Interface range | Dezelfde instelling op meerdere poorten | `interface range GigabitEthernet0/1 - 8` |
| `Switch(config-line)#` | Line configuration | Console en vty-lijnen | `line vty 0 15` |
| `Switch(config-vlan)#` | VLAN configuration | VLAN-naam en eigenschappen | `vlan 10` |

De hostnaam in de prompt (hier `Switch`) komt uit `hostname`.

## Navigeren

```cisco change
enable
configure terminal
interface GigabitEthernet0/1
exit
end
disable
```

- `exit` gaat een niveau terug. `end` (of Ctrl+Z) springt direct terug naar privileged EXEC.
- `disable` gaat van privileged EXEC terug naar user EXEC.
- `do` laat je een EXEC-opdracht uitvoeren vanuit een configuratiemodus, bijvoorbeeld `do show vlan brief`.

> [!INFO] Deze opdrachten wisselen alleen van modus en wijzigen zelf geen configuratie. Ze zijn als `change` gemarkeerd omdat je na `configure terminal` configuratie kunt wijzigen.

## Hulp en afkortingen

- `?` toont de beschikbare opdrachten op die plek. `sh?` toont alles dat met `sh` begint. `show ?` toont de vervolgopties.
- Tab vult een uniek begin van een woord aan.
- Afkortingen werken zolang ze uniek zijn: `sh int status` is `show interfaces status`; `conf t` is `configure terminal`.
- Pijl-omhoog of Ctrl+P haalt de vorige opdracht terug. `show history` toont de opdrachtgeschiedenis.
- `no <opdracht>` maakt een instelling ongedaan. `default interface GigabitEthernet0/1` zet een poort terug naar de standaardinstelling.

## Uitvoer filteren met een pipe

```cisco safe
show running-config | include hostname
show running-config | section interface GigabitEthernet0/1
show running-config | begin line vty
show interfaces status | exclude notconnect
terminal length 0
```

- `include` toont alleen regels met de tekst, `exclude` verbergt ze, `begin` start bij de eerste treffer, `section` toont het hele configuratieblok.
- `terminal length 0` zet het pagineren (`--More--`) uit voor deze sessie.

## Veelvoorkomende foutmeldingen

| Melding | Betekenis |
|---|---|
| `% Invalid input detected at '^' marker.` | Typefout of de opdracht bestaat niet in deze modus of op dit platform. Het `^` wijst de plek aan. |
| `% Incomplete command.` | Opdracht mist een argument. Gebruik `?` om te zien wat er nog hoort. |
| `% Ambiguous command: "sh i"` | De afkorting past op meer dan een opdracht. Typ meer letters. |

Krijg je `Invalid input` op een opdracht die in de handleiding staat, controleer dan eerst de modus (prompt). Een `show`-opdracht vereist vaak privileged EXEC; een `switchport`-opdracht werkt alleen in een interface-modus en niet op een routed of SVI-interface.

## Controle achteraf

```cisco safe
show privilege
show running-config | include hostname
```

## Waarschuwingen

> [!LET OP] Wijzigingen in de running-config zijn direct actief maar verdwijnen bij een herstart als je ze niet opslaat. Zie het artikel over opslaan van de configuratie.

---
id: cisco-show-commando-overzicht-switch
title: Cisco switch: overzicht van de belangrijkste show-opdrachten
category: cisco
subcategory: Basis
description: Naslag van show-opdrachten voor Catalyst/IOS-switches om VLAN's, trunks, spanning tree, poortstatus, MAC-tabel en beveiliging te controleren, met aanwijzingen wanneer je welke gebruikt.
kind: reference
platform: Cisco IOS en IOS XE (Catalyst-switches); niet elke opdracht bestaat op elk platform
version: Opdrachtnamen kunnen per versie verschillen (bijvoorbeeld mac address-table of mac-address-table)
difficulty: beginner
tech: [Cisco IOS, show]
tags: [cisco, show, show vlan brief, show interfaces status, show interfaces trunk, show mac address-table, show spanning-tree, show etherchannel summary, show port-security, show ip interface brief, show version, show running-config, naslag, cheat sheet, spiekbriefje]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-cli-modi-navigatie, cisco-show-vlan-trunk-status, cisco-mac-adrestabel, cisco-show-spanning-tree-lezen, cisco-l2-troubleshooting-diagnosepad]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12); exacte syntaxis per platform en IOS-versie controleren
---

## Doel

Een compacte lijst van lees-opdrachten die je gebruikt bij het inrichten en troubleshooten van een Cisco-switch. Alle opdrachten wijzigen niets.

## Basisinformatie

```cisco safe
show version
show running-config
show startup-config
show ip interface brief
show clock
show logging
```

- `show version`: IOS-versie, model, uptime, serienummer en configuratieregister.
- `show logging`: bufferlog met onder meer link-, STP- en err-disable-meldingen. Of er een buffer is, hangt van `logging buffered` af.

## Poorten en VLAN's

```cisco safe
show interfaces status
show interfaces GigabitEthernet0/1
show interfaces GigabitEthernet0/1 switchport
show interfaces counters errors
show vlan brief
show vlan id 10
show interfaces trunk
```

## Laag 2-gedrag

```cisco safe
show mac address-table
show mac address-table dynamic interface GigabitEthernet0/1
show spanning-tree
show spanning-tree summary
show etherchannel summary
show cdp neighbors
show lldp neighbors
```

## Beveiliging

```cisco safe
show port-security
show port-security interface GigabitEthernet0/1
show ip dhcp snooping
show ip dhcp snooping binding
show ip arp inspection
show errdisable recovery
show interfaces status err-disabled
```

## Welke opdracht bij welke vraag?

| Vraag | Opdracht |
|---|---|
| Is de poort up en welk VLAN, snelheid en duplex? | `show interfaces status` |
| Zit de poort in het juiste VLAN? | `show vlan brief` |
| Welke VLAN's lopen over de trunk? | `show interfaces trunk` |
| Op welke poort zie ik dit MAC-adres? | `show mac address-table address <mac>` |
| Wie is root bridge? | `show spanning-tree` |
| Is de bundel compleet? | `show etherchannel summary` |
| Waarom staat de poort err-disabled? | `show interfaces status err-disabled` en `show logging` |
| Welke buurapparaten zie ik? | `show cdp neighbors` of `show lldp neighbors` |

> [!VERIFIEER] `show mac address-table` heet op oudere IOS-versies `show mac-address-table`. Controleer de juiste vorm op het gebruikte platform met `show ?`.

## Controle achteraf

Elke opdracht hierboven is zelf een controle. Gebruik `| include` of `| section` om uitvoer te beperken (zie het artikel over de CLI).

---
id: cisco-vlan-aanmaken-toewijzen
title: Cisco VLAN aanmaken en poorten toewijzen (access)
category: cisco
subcategory: VLAN
description: VLAN's aanmaken, een naam geven en access-poorten eraan toewijzen op een Cisco IOS-switch, inclusief poortbereik, controle en de bekende valkuilen zoals vlan.dat.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Standaard VLAN-bereik 1-1005; uitgebreide VLAN's (1006-4094) zijn afhankelijk van platform en VTP-modus
difficulty: beginner
tech: [Cisco IOS, VLAN]
tags: [vlan, vlan aanmaken, vlan toewijzen, access port, switchport mode access, switchport access vlan, interface range, show vlan brief, vlan.dat, name, native vlan, default vlan, vlan 1, extended vlan]
wp: [B1-K2-W1, B1-K2-W2]
related: [vlan-trunking-cisco-ios, cisco-trunk-8021q-native-vlan, cisco-show-vlan-trunk-status, cisco-vlan-ontwerp-voorbeeld, vlan-subnetplan-vlsm, cisco-voice-vlan]
rights: Privileged EXEC; configuratie via global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12); exacte syntaxis per platform en IOS-versie controleren
source: IEEE 802.1Q (VLAN-tagging) | https://www.ieee802.org/1/ | general | niet live gecontroleerd (2026-12)
---

## Doel

Een VLAN is een apart layer-2-domein op een switch. Je maakt het aan, geeft het een naam en wijst access-poorten toe. Een access-poort hoort bij precies een VLAN en verstuurt verkeer zonder tag naar de aangesloten pc, printer of server.

## Voor je begint

- Bepaal het VLAN-nummer, de naam en het IP-bereik (zie het artikel over een VLAN-subnetplan).
- Op de meeste switches zit elke poort standaard in VLAN 1. VLAN 1 kun je niet verwijderen.
- Bekijk eerst de huidige situatie met `show vlan brief`.

## Procedure

1. Maak het VLAN aan en geef het een naam.
2. Zet de poort in access-modus en wijs het VLAN toe.
3. Controleer.
4. Sla de configuratie op.

```cisco change admin
configure terminal
vlan 10
 name ADMIN
vlan 20
 name SERVERS
exit
interface GigabitEthernet0/1
 description pc-balie-01
 switchport mode access
 switchport access vlan 10
interface range GigabitEthernet0/2 - 8
 switchport mode access
 switchport access vlan 10
end
copy running-config startup-config
```

Wijs je een poort toe aan een VLAN dat nog niet bestaat, dan maakt IOS het VLAN op veel platformen automatisch aan. Wees daar niet afhankelijk van: maak VLAN's altijd expliciet aan en geef ze een naam.

> [!VERIFIEER] Of een niet-bestaand VLAN automatisch wordt aangemaakt bij `switchport access vlan` verschilt per platform en VTP-modus. In VTP-clientmodus kun je geen VLAN's aanmaken.

## Een VLAN of poort terugzetten

```cisco change admin
configure terminal
interface GigabitEthernet0/1
 no switchport access vlan
exit
no vlan 20
end
```

> [!WAARSCHUWING] Verwijder je een VLAN waaraan nog poorten zijn toegewezen, dan worden die poorten inactief en sturen ze geen verkeer meer. Verplaats eerst de poorten (`switchport access vlan`) en verwijder daarna het VLAN.

## Controle achteraf

```cisco safe
show vlan brief
show vlan id 10
show interfaces GigabitEthernet0/1 switchport
```

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi0/9, Gi0/10, Gi0/11, Gi0/12
10   ADMIN                            active    Gi0/1, Gi0/2, Gi0/3, Gi0/4
20   SERVERS                          active
1002 fddi-default                     act/unsup
1003 token-ring-default               act/unsup
1004 fddinet-default                  act/unsup
1005 trnet-default                    act/unsup
```

De VLAN's 1002 t/m 1005 zijn standaard aanwezig en niet te verwijderen. Een trunkpoort verschijnt niet in de kolom Ports van `show vlan brief`; gebruik daarvoor `show interfaces trunk`.

## Veelvoorkomende fouten

- De client krijgt een verkeerd adres of geen adres: de poort zit in het verkeerde VLAN of het VLAN is niet aangemaakt.
- De poort staat in `switchport mode dynamic auto` (standaard op veel switches): zet expliciet `switchport mode access`.
- VLAN niet over de trunk toegestaan: het VLAN bestaat lokaal, maar de andere switch krijgt het niet. Zie het artikel over trunking.
- Na vervangen van een switch ontbreekt de VLAN-database: de VLAN's staan in `vlan.dat` in flash en niet altijd in de config. Zie het artikel over opslaan en herstellen.

---
id: cisco-voice-vlan
title: Cisco voice VLAN voor IP-telefoons instellen
category: cisco
subcategory: VLAN
description: Een apart voice VLAN configureren naast het data-VLAN op een access-poort zodat een IP-telefoon en de pc daarachter gescheiden verkeer krijgen, met controle en bekende valkuilen.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst access-switches)
version: Voice VLAN-ondersteuning en aanvullende QoS-opdrachten verschillen per platform
difficulty: gemiddeld
tech: [Cisco IOS, VLAN, VoIP, CDP, LLDP-MED]
tags: [voice vlan, switchport voice vlan, ip-telefoon, ip phone, voip, data vlan, access port, cdp, lldp-med, poe, power over ethernet, qos, mls qos trust, telefoon pc doorlus]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-vlan-aanmaken-toewijzen, cisco-cdp-lldp, cisco-trunk-8021q-native-vlan, cisco-vlan-ontwerp-voorbeeld, cisco-show-vlan-trunk-status]
rights: Privileged EXEC; configuratie via global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12); exacte syntaxis per platform en IOS-versie controleren
---

## Doel

Veel IP-telefoons hebben een tweede poort waarop een pc wordt aangesloten. Met een voice VLAN scheid je telefoonverkeer van pc-verkeer op dezelfde switchpoort. De poort blijft een access-poort voor data (untagged), terwijl de telefoon zijn eigen verkeer taggt met het voice-VLAN.

## Hoe het werkt

- De poort heeft een data-VLAN (`switchport access vlan`) en een voice-VLAN (`switchport voice vlan`).
- De switch vertelt de telefoon via CDP (of LLDP-MED, afhankelijk van telefoon en configuratie) welk voice-VLAN die moet gebruiken.
- De telefoon verstuurt zijn eigen frames met een 802.1Q-tag voor het voice-VLAN; de pc erachter blijft untagged in het data-VLAN.

## Procedure

Voorbeeld: data-VLAN 10 (ADMIN) en voice-VLAN 150 (VOICE).

```cisco change admin
configure terminal
vlan 150
 name VOICE
exit
interface GigabitEthernet0/1
 description telefoon+pc balie
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 150
 spanning-tree portfast
end
copy running-config startup-config
```

> [!VERIFIEER] QoS-instellingen voor voice (zoals `mls qos trust device cisco-phone` of AutoQoS) zijn platformafhankelijk en bij nieuwere Catalyst-platformen anders. Raadpleeg de documentatie van het gebruikte model; dit artikel behandelt alleen de VLAN-kant.

## Controle achteraf

```cisco safe
show interfaces GigabitEthernet0/1 switchport
show vlan brief
show cdp neighbors
```

```text output
Name: Gi0/1
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 10 (ADMIN)
Voice VLAN: 150 (VOICE)
```

De regel `Voice VLAN` moet het juiste VLAN tonen. Zie je `none`, dan is `switchport voice vlan` niet (goed) toegepast.

## Veelvoorkomende fouten

- Telefoon krijgt geen IP-adres in het voice-VLAN: er is geen DHCP-scope voor VLAN 150, of de DHCP-relay (`ip helper-address` op de SVI) ontbreekt.
- Telefoon blijft in het data-VLAN: CDP is uitgeschakeld op de poort of de telefoon gebruikt LLDP-MED terwijl de switch dat niet aanbiedt.
- Voice-VLAN bestaat niet op de uplink: de trunk naar de distributielaag staat het VLAN niet toe.
- Port-security met maximum 1 op een telefoonpoort: telefoon en pc samen zijn twee MAC-adressen; het maximum is te laag en de poort gaat err-disabled.

> [!TIP] Zet bij gebruik van port-security op telefoonpoorten het maximum minstens op 2 of 3 en gebruik niet een onbeperkt aantal.

---
id: cisco-trunk-8021q-native-vlan
title: Cisco 802.1Q-trunk en native VLAN instellen
category: cisco
subcategory: VLAN
description: Een 802.1Q-trunk tussen twee switches instellen, het native VLAN en allowed VLAN-lijst bepalen, en een native VLAN-mismatch herkennen en oplossen.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches); sommige platformen vereisen trunk encapsulation
version: switchport trunk encapsulation dot1q is nodig op platformen die ook ISL ondersteunen; nieuwere switches kennen alleen 802.1Q
difficulty: gemiddeld
tech: [Cisco IOS, 802.1Q, VLAN, trunking]
tags: [trunk, trunking, 802.1q, dot1q, native vlan, allowed vlan, switchport trunk allowed vlan, switchport trunk native vlan, native vlan mismatch, tagged, untagged, vlan hopping, isl, switchport trunk encapsulation, add, remove]
wp: [B1-K2-W1, B1-K2-W2]
related: [vlan-trunking-cisco-ios, cisco-dtp-uitschakelen, cisco-vlan-aanmaken-toewijzen, cisco-show-vlan-trunk-status, cisco-switch-hardening, cisco-l2-troubleshooting-diagnosepad]
rights: Privileged EXEC; configuratie via global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12); exacte syntaxis per platform en IOS-versie controleren
source: IEEE 802.1Q (VLAN-tagging) | https://www.ieee802.org/1/ | general | niet live gecontroleerd (2026-12)
---

## Doel

Een trunk draagt meerdere VLAN's over een fysieke verbinding. Elk frame krijgt een 802.1Q-tag, behalve frames van het native VLAN, die untagged worden verstuurd. Dit artikel beschrijft de beveiligings- en onderhoudsaspecten die in het basisartikel over VLAN's en trunking minder aandacht krijgen.

## Concepten

- **Tagged VLAN's**: dragen een 4-byte tag met het VLAN-nummer.
- **Native VLAN**: het VLAN waarvan het verkeer untagged over de trunk gaat. Standaard is dat VLAN 1. Beide kanten van de trunk moeten hetzelfde native VLAN gebruiken.
- **Allowed VLAN's**: standaard mag elk VLAN over de trunk. Beperk dit tot wat nodig is.

## Procedure

Voorbeeld: uplink `Gi0/24` draagt VLAN 10, 20 en 150, met native VLAN 999 (ongebruikt).

```cisco change admin
configure terminal
vlan 999
 name NATIVE-NIET-GEBRUIKT
exit
interface GigabitEthernet0/24
 description uplink naar SW-DIST-01
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,150
 switchport nonegotiate
end
copy running-config startup-config
```

> [!VERIFIEER] De opdracht `switchport trunk encapsulation dot1q` bestaat alleen op platformen die meer dan een encapsulatie ondersteunen. Op switches die alleen 802.1Q kennen geeft IOS een foutmelding op deze regel; laat de regel dan weg. De tegenzijde moet ook trunk-modus en hetzelfde native VLAN hebben.

## Allowed-lijst veilig aanpassen

Met `switchport trunk allowed vlan <lijst>` vervang je de hele lijst. Een vergissing kan de beheerverbinding verbreken. Gebruik `add` of `remove` om één VLAN toe te voegen of weg te halen.

```cisco change admin
configure terminal
interface GigabitEthernet0/24
 switchport trunk allowed vlan add 30
 switchport trunk allowed vlan remove 150
end
```

> [!WAARSCHUWING] `switchport trunk allowed vlan 30` zonder `add` vervangt de volledige lijst door alleen VLAN 30. Alle andere VLAN's vallen dan weg, ook het beheer-VLAN waarover je mogelijk verbonden bent. Werk over een console of een tweede pad.

## Controle achteraf

```cisco safe
show interfaces trunk
show interfaces GigabitEthernet0/24 switchport
show running-config interface GigabitEthernet0/24
```

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/24      on           802.1q         trunking      999

Port        Vlans allowed on trunk
Gi0/24      10,20,150

Port        Vlans allowed and active in management domain
Gi0/24      10,20,150

Port        Vlans in spanning tree forwarding state and not pruned
Gi0/24      10,20,150
```

## Native VLAN-mismatch herkennen

Staat de ene kant op native VLAN 1 en de andere op 999, dan zie je in de log meldingen als:

```text output
%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on GigabitEthernet0/24 (999), with SW-DIST-01 GigabitEthernet0/1 (1).
```

Gevolgen: verkeer van het native VLAN komt in het verkeerde VLAN terecht en STP kan afwijkend gedrag tonen. Los het op door aan beide kanten hetzelfde native VLAN in te stellen.

> [!INFO] De exacte tekst van logmeldingen kan per IOS-versie verschillen. De melding hierboven is een voorbeeld.

## Veelvoorkomende fouten

- VLAN ontbreekt in de allowed-lijst of bestaat niet op de andere switch: verkeer komt niet door.
- Trunk komt niet op: een kant staat op `access`, of beide kanten op `dynamic auto`. Zie het artikel over DTP.
- Native VLAN 1 laten staan en daar gebruikers in zetten: vergroot het risico op VLAN-hopping. Gebruik een ongebruikt native VLAN en laat geen gebruikerspoorten daarin staan.

---
id: cisco-dtp-uitschakelen
title: DTP (Dynamic Trunking Protocol) begrijpen en uitschakelen
category: cisco
subcategory: VLAN
description: Wat DTP doet, welke switchport-modi er zijn, waarom je DTP op gebruikerspoorten en trunks uitschakelt en hoe je dat controleert op een Cisco IOS-switch.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Standaardmodus (dynamic auto of dynamic desirable) verschilt per platform
difficulty: gemiddeld
tech: [Cisco IOS, DTP, trunking, VLAN]
tags: [dtp, dynamic trunking protocol, switchport mode, dynamic auto, dynamic desirable, nonegotiate, switchport nonegotiate, trunk onderhandelen, vlan hopping, show dtp interface, access, trunk, security hardening]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-trunk-8021q-native-vlan, cisco-switch-hardening, cisco-unused-ports-beveiligen, cisco-vlan-aanmaken-toewijzen, vlan-trunking-cisco-ios]
rights: Privileged EXEC; configuratie via global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12); exacte syntaxis per platform en IOS-versie controleren
---

## Doel

DTP is een Cisco-protocol waarmee twee switches onderling kunnen afspreken of een verbinding een trunk wordt. Dat is handig in een lab, maar onwenselijk op productiepoorten: een aangesloten apparaat dat DTP spreekt kan een trunk afdwingen en zo toegang krijgen tot meerdere VLAN's.

## Modi

| Modus | Gedrag |
|---|---|
| `switchport mode access` | Poort is altijd access. Er wordt niet onderhandeld op een trunk. |
| `switchport mode trunk` | Poort is altijd trunk en stuurt nog wel DTP-berichten. |
| `switchport mode dynamic auto` | Wordt trunk als de andere kant erom vraagt. |
| `switchport mode dynamic desirable` | Vraagt actief om een trunk. |
| `switchport nonegotiate` | Stuurt geen DTP-berichten. Alleen toegestaan op access of trunk. |

Twee poorten in `dynamic auto` vormen nooit een trunk; `auto` met `desirable` of `trunk` wel.

## Procedure

Gebruikerspoort: expliciet access en geen onderhandeling. Uplink: expliciet trunk met `nonegotiate`.

```cisco change admin
configure terminal
interface range GigabitEthernet0/1 - 20
 switchport mode access
 switchport nonegotiate
interface GigabitEthernet0/24
 switchport mode trunk
 switchport nonegotiate
end
copy running-config startup-config
```

> [!VERIFIEER] Op sommige platformen is `switchport nonegotiate` niet toegestaan zolang de poort nog in een dynamic modus staat; zet eerst `switchport mode access` of `trunk`. Op access-poorten is `nonegotiate` bij sommige modellen overbodig omdat access al niet onderhandelt; het ondersteunde gedrag per platform controleren.

## Controle achteraf

```cisco safe
show dtp interface GigabitEthernet0/24
show interfaces GigabitEthernet0/24 switchport
show interfaces trunk
```

In `show interfaces ... switchport` hoort bij Negotiation of Trunking de waarde `Off` te staan als `nonegotiate` actief is. De administratieve modus (`Administrative Mode`) toont `trunk` of `static access`, niet `dynamic auto`.

## Veelvoorkomende fouten

- Uplink niet op trunk omdat beide kanten `dynamic auto` zijn: zet een kant op `trunk` of `desirable`.
- `nonegotiate` op een kant zetten terwijl de andere kant nog `dynamic desirable` is: de tegenzijde stuurt DTP, krijgt geen antwoord en wordt geen trunk. Zet beide kanten expliciet op `trunk`.
- Een ander merk switch of server (bijvoorbeeld hypervisor-host) op een poort in `dynamic` modus: gedrag is onvoorspelbaar. Stel de poort altijd expliciet in.

## Waarschuwingen

> [!WAARSCHUWING] Wijzig de modus van een uplink alleen met console- of out-of-band-toegang. Een mismatch tussen `trunk` en `access` onderbreekt de verbinding.

---
id: cisco-vtp-concept-modi-versies
title: Cisco VTP: wat het doet, modi en versies
category: cisco
subcategory: VLAN
description: Uitleg van VLAN Trunking Protocol (VTP): domeinen, de modi server, client, transparent en off, de verschillen tussen versie 1, 2 en 3 en waarom veel beheerders VTP uitzetten.
kind: concept
platform: Cisco IOS en IOS XE (Catalyst-switches); ondersteuning van versie 3 en modus off verschilt per platform
version: VTP versie 1, 2 en 3; standaardmodus en standaardversie per platform controleren
difficulty: gemiddeld
tech: [Cisco IOS, VTP]
tags: [cisco, vtp, vlan trunking protocol, vtp server, vtp client, vtp transparent, vtp off, vtp domain, vtp version 3, revision number, vlan.dat, vlan database, vlan synchronisatie, vlan propagatie, trunk, vtp pruning]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-vtp-configuratie-transparent-uit, cisco-vtp-revision-risico-herstel, cisco-vlan-aanmaken-toewijzen, cisco-trunk-8021q-native-vlan]
rights: Alleen lezen of configureren in privileged EXEC; configuratie vereist enable
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VTP (VLAN Trunking Protocol) is een Cisco-protocol dat de VLAN-database over trunkpoorten naar andere switches verspreidt. Je maakt een VLAN op een switch aan en de andere switches in hetzelfde VTP-domein nemen het over. Het bespaart handwerk in grote netwerken, maar een fout kan het hele VLAN-ontwerp overschrijven. Dit artikel legt de begrippen uit zodat je een bewuste keuze maakt.

## Hoe VTP werkt

- Switches met dezelfde **domeinnaam** (en hetzelfde wachtwoord, als dat is ingesteld) wisselen VTP-advertenties uit.
- VTP-berichten gaan alleen over **trunkpoorten**. Een access-poort stuurt ze niet.
- Elke wijziging in de VLAN-database verhoogt het **configuration revision number**. De switch met het hoogste revisienummer wint: de andere switches in het domein nemen zijn VLAN-lijst over.
- VTP verspreidt VLAN-definities (id en naam), niet de toewijzing van poorten aan VLAN's. Die stel je per switch in.

## De vier modi

| Modus | VLAN's aanmaken of wijzigen | Neemt advertenties over | Stuurt advertenties door |
|---|---|---|---|
| `server` | Ja | Ja | Ja |
| `client` | Nee | Ja | Ja |
| `transparent` | Ja, alleen lokaal | Nee | Ja (bij versie 2 en 3; bij versie 1 alleen als het domein gelijk is) |
| `off` | Ja, alleen lokaal | Nee | Nee |

> [!INFO] De modus `off` bestaat niet op alle platforms en versies. Controleer met `vtp mode ?` welke modi jouw switch kent.

## Versies

| Versie | Kenmerken |
|---|---|
| 1 | Normale VLAN's (1 tot en met 1005). |
| 2 | Ondersteunt onder meer Token Ring en doet een consistentiecontrole op lokaal ingevoerde wijzigingen. In de praktijk vrijwel gelijk aan versie 1 voor Ethernet. |
| 3 | Ondersteunt uitgebreide VLAN's (tot 4094), een primary-server-concept dat onbedoeld overschrijven beperkt en het verspreiden van meer databases (bijvoorbeeld MST). Het wachtwoord kan verborgen worden opgeslagen. |

> [!VERIFIEER] Versie 3 en de exacte kenmerken per modus zijn afhankelijk van platform en IOS-versie. Controleer in de documentatie van je Catalyst-model voordat je op versie 3 vertrouwt.

## Waarom veel netwerken VTP niet gebruiken

- Een switch met een hoger revisienummer (bijvoorbeeld uit een lab of een ander netwerk) kan bij aansluiten alle VLAN's in het domein overschrijven of wissen. Zie het artikel over dit risico.
- Het voordeel (minder handwerk) weegt in kleine netwerken en bij automatisering of sjablonen niet op tegen het risico.
- Veel ontwerpen kiezen daarom `vtp mode transparent` of `off` en beheren VLAN's per switch via een standaardconfiguratie.

## Inzien wat een switch doet

```cisco safe
show vtp status
show vtp password
show vtp counters
```

Let in `show vtp status` op `VTP Operating Mode`, `VTP Domain Name`, `Configuration Revision` en het aantal bestaande VLAN's.

## Veelvoorkomende fouten

- Aannemen dat VTP poorttoewijzing mee-synchroniseert. Dat doet het niet.
- Een nieuwe of tweedehands switch aansluiten zonder eerst `show vtp status` te controleren (revisienummer en modus).
- Een domeinnaam die een letter of hoofdletter afwijkt, waardoor niets synchroniseert.
- Een client proberen te gebruiken om een VLAN aan te maken: de opdracht wordt geweigerd.

## Controle achteraf

```cisco safe
show vtp status
show vlan brief
```

---
id: cisco-vtp-configuratie-transparent-uit
title: Cisco VTP configureren: transparent, server en client
category: cisco
subcategory: VLAN
description: Stappen om VTP in te stellen of juist uit te zetten op een Catalyst-switch: domein, modus, versie en wachtwoord, met controle via show vtp status en het gedrag van VLAN's bij een moduswijziging.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches); modus off en versie 3 niet overal beschikbaar
version: Syntaxis van vtp mode, vtp domain en vtp version kan per platform afwijken
difficulty: gemiddeld
tech: [Cisco IOS, VTP]
tags: [cisco, vtp, vtp mode transparent, vtp mode server, vtp mode client, vtp mode off, vtp domain, vtp version, vtp password, show vtp status, vtp uitzetten, vlan synchronisatie, configuratie]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-vtp-concept-modi-versies, cisco-vtp-revision-risico-herstel, cisco-vlan-aanmaken-toewijzen, cisco-cli-modi-navigatie]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VTP veilig instellen. In de meeste kleine en middelgrote netwerken is `transparent` of `off` de veilige keuze. Wil je VTP wel gebruiken, dan richt je een server en clients in met een domeinnaam en een wachtwoord.

## Voor je begint

- Controleer eerst de huidige staat met `show vtp status`. Noteer modus, domein en revisienummer.
- Weet welke VLAN's in gebruik zijn. Een moduswijziging op een client kan VLAN's laten verdwijnen zodra er een nieuwe advertentie binnenkomt.
- Zorg voor console- of out-of-band-toegang bij wijzigingen op uplink-switches.

```cisco safe
show vtp status
show vlan brief
```

## Optie 1: VTP uitzetten (transparent)

```cisco change
configure terminal
vtp mode transparent
end
copy running-config startup-config
```

- In transparent mode staan de VLAN's in de running-config. Ze blijven bestaan en je beheert ze lokaal.
- De switch geeft VTP-advertenties van anderen door, maar leert er zelf niets van.

## Optie 2: VTP volledig uit

```cisco change
configure terminal
vtp mode off
end
```

> [!VERIFIEER] `vtp mode off` is niet op alle platforms beschikbaar en bij sommige versies alleen bij VTP versie 3. Test met `vtp mode ?`.

## Optie 3: een VTP-server met clients

Op de server:

```cisco change
configure terminal
vtp domain KANTOOR
vtp version 2
vtp password GeheimWachtwoord1
vtp mode server
end
```

Op elke client:

```cisco change
configure terminal
vtp domain KANTOOR
vtp version 2
vtp password GeheimWachtwoord1
vtp mode client
end
```

> [!LET OP] Het wachtwoord in dit voorbeeld is verzonnen. Gebruik een eigen wachtwoord en zet het niet in documentatie die iedereen kan lezen.

- De domeinnaam is hoofdlettergevoelig.
- Op sommige IOS-versies neemt een switch met een leeg domein het domein over van de eerste advertentie. Stel het bij voorkeur zelf in.
- Gebruik een trunk tussen de switches; VTP reist niet over access-poorten.

## Voorbeelduitvoer

```text output
Switch# show vtp status
VTP Version capable             : 1 to 3
VTP version running             : 2
VTP Domain Name                 : KANTOOR
VTP Pruning Mode                : Disabled
VTP Traps Generation            : Disabled
Configuration Revision          : 7
Maximum VLANs supported locally : 1005
Number of existing VLANs        : 12
VTP Operating Mode              : Server
```

Dit is een voorbeeld; de exacte regels verschillen per platform.

## Veelvoorkomende fouten

- Op een client een VLAN willen aanmaken. De switch weigert dit met een melding dat VTP VLAN-configuratie in clientmodus niet is toegestaan.
- Domeinnaam of wachtwoord verschilt op een client, waardoor de VLAN-lijst niet verandert.
- Alle switches op `server` laten staan. Elke switch mag dan VLAN's wijzigen, wat het overschrijfrisico vergroot.
- Vergeten dat in server- en clientmodus de VLAN's in een apart bestand (`vlan.dat`) staan en niet in de running-config.

## Controle achteraf

```cisco safe
show vtp status
show vlan brief
show interfaces trunk
```

Controleer op elke switch dat modus, domein en het aantal VLAN's kloppen en dat de trunks actief zijn.

---
id: cisco-vtp-revision-risico-herstel
title: Cisco VTP: revisienummer, overschrijven van VLAN's en herstel
category: cisco
subcategory: VLAN
description: Waarom een switch met een hoger VTP-revisienummer alle VLAN's in het domein kan wissen, hoe je het risico voorkomt voor je een switch aansluit en hoe je herstelt als VLAN's plotseling verdwenen zijn.
kind: troubleshooting
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Gedrag geldt voor VTP versie 1 en 2; versie 3 beperkt overschrijven met een primary server
difficulty: gevorderd
tech: [Cisco IOS, VTP]
tags: [cisco, vtp, revision number, configuration revision, vlans verdwenen, vlan gewist, vtp overschrijven, vlan.dat, vtp reset, switch toevoegen, lab switch, vtp domain wijzigen, storing]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-vtp-concept-modi-versies, cisco-vtp-configuratie-transparent-uit, cisco-vlan-aanmaken-toewijzen, cisco-vlan-verwijderen-inactieve-poorten]
rights: Privileged EXEC; herstel vereist configuratie en bij voorkeur console-toegang
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een enkele switch in een VTP-domein alle VLAN's kan overschrijven, dit voorkomen en herstellen.

## Wat er misgaat

In VTP versie 1 en 2 geldt: de advertentie met het **hoogste revisienummer** is de waarheid. Dat getal zegt niets over de volledigheid van de VLAN-lijst. Sluit je een switch aan die:

- in dezelfde VTP-domeinnaam zit (en hetzelfde wachtwoord heeft, indien ingesteld),
- in server- of clientmodus staat,
- een hoger revisienummer heeft dan de rest, bijvoorbeeld door eerder testwerk in een lab,

dan nemen alle andere switches de (vaak kleinere) VLAN-lijst van die switch over. VLAN's verdwijnen, poorten worden inactief en gebruikers vallen weg.

## Voorkomen: voor je een switch aansluit

1. Controleer de nieuwe switch op de console:

```cisco safe
show vtp status
show vlan brief
```

2. Zet de revisie terug naar 0. Een bekende methode is de modus tijdelijk op transparent zetten en daarna terug, of een andere domeinnaam kiezen en terugzetten:

```cisco change
configure terminal
vtp mode transparent
vtp mode server
end
```

> [!VERIFIEER] Of het wisselen van modus het revisienummer naar 0 zet is per platform en versie verschillend. Controleer met `show vtp status` dat `Configuration Revision` daadwerkelijk 0 is voor je de switch aansluit.

3. Beste maatregel: zet nieuwe switches voor aansluiting op `vtp mode transparent` (of `off`). Dan kunnen ze niets overschrijven.

## Herstellen als VLAN's verdwenen zijn

1. Stop verdere schade: haal de verdachte switch van het netwerk of zet de trunk uit (`shutdown` op de uplink).
2. Controleer op elke switch `show vtp status`. Welke heeft het hoogste revisienummer?
3. Heb je een back-up van de configuratie of het VLAN-overzicht? Maak de VLAN's opnieuw aan op de server:

```cisco change
configure terminal
vlan 10
 name MEDEWERKERS
vlan 20
 name GASTEN
end
```

4. Elke nieuwe wijziging verhoogt het revisienummer en wordt weer naar de clients gepusht. Controleer daarna `show vlan brief` op meerdere switches.

> [!INFO] Een poort die aan een verwijderd VLAN was toegewezen blijft aan dat VLAN-nummer gekoppeld maar is inactief. Zodra het VLAN opnieuw bestaat, werkt de poort weer zonder dat je de poortconfiguratie wijzigt.

## Bestand vlan.dat

Op switches in server- en clientmodus staan VLAN's in `vlan.dat` in flash en niet in de running-config. Dat bestand verwijderen wist alle VLAN's lokaal na de volgende herstart:

```cisco danger admin
delete flash:vlan.dat
```

> [!GEVAAR] Doe dit alleen op een switch die je bewust wilt resetten en nooit op een productie-uplink zonder back-up. Het pad (`flash:` of `bootflash:`) verschilt per platform.

## Controle achteraf

```cisco safe
show vtp status
show vlan brief
show interfaces status
```

## Veelvoorkomende fouten

- Een switch uit een andere omgeving aansluiten zonder VTP-controle.
- Alleen de running-config terugzetten en vergeten dat `vlan.dat` apart staat.
- Denken dat een wachtwoord het risico wegneemt: het voorkomt alleen onbedoeld koppelen tussen verschillende wachtwoorden, niet een bewuste of bekende combinatie.

---
id: cisco-stp-concept-uitleg
title: Spanning Tree Protocol uitgelegd: root bridge, poortrollen en poortstatussen
category: cisco
subcategory: STP
description: Conceptuele uitleg van Spanning Tree op Cisco-switches: hoe de root bridge wordt gekozen, hoe poortrollen worden bepaald, welke timers en poortstatussen er zijn en het verschil tussen STP, PVST+ en Rapid-PVST+.
kind: concept
platform: Cisco IOS en IOS XE (Catalyst-switches); standaardmodus verschilt per platform
version: IEEE 802.1D, 802.1w en Cisco PVST+/Rapid-PVST+
difficulty: gemiddeld
tech: [Cisco IOS, STP, RSTP]
tags: [cisco, stp, spanning tree, pvst+, rapid-pvst, rstp, root bridge, bridge id, root port, designated port, alternate port, blocking, forwarding, listening, learning, bpdu, lus, loop, broadcast storm, path cost, uitleg, concept, 802.1d, 802.1w]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-stp-rapid-pvst-configureren, cisco-stp-root-bridge-instellen, cisco-show-spanning-tree-lezen, cisco-stp-portfast-bpduguard, cisco-stp-pathcost-poortprioriteit]
rights: Geen; conceptartikel
status: practice
errorcodes: []
source: IEEE 802.1D en 802.1w (Spanning Tree Protocol en Rapid STP) | https://www.ieee802.org/1/ | general | niet live gecontroleerd (2026-12)
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Layer 2 kent geen TTL. Bij een lus tussen switches blijft een broadcast eindeloos rondgaan en groeit tot een **broadcast storm**. Spanning Tree Protocol (STP) voorkomt dit door redundante links logisch te blokkeren tot ze nodig zijn.

## Bridge ID en root bridge

- Elke switch heeft per VLAN een **Bridge ID**: priority (standaard 32768) plus VLAN-nummer (system ID extension) plus MAC-adres.
- De switch met de **laagste Bridge ID** wordt de **root bridge**. Bij gelijke priority beslist het laagste MAC-adres.
- De priority is een veelvoud van 4096 omdat 12 bits voor het VLAN-nummer zijn gebruikt. VLAN 10 met standaard priority 32768 toont als 32778.
- Zonder ingreep kan een oude, trage switch de root worden. Stel de root dus bewust in.

## Poortrollen

| Rol | Betekenis |
|---|---|
| Root port | Op niet-rootswitches de poort met de laagste padkosten naar de root. Een per switch per VLAN. |
| Designated port | Per segment de poort die verkeer richting root doorgeeft. Alle poorten van de root zijn designated. |
| Alternate | (Rapid STP) Reservepad naar de root; geblokkeerd. |
| Backup | (Rapid STP) Reserve voor een designated poort op hetzelfde segment; zeldzaam. |
| Disabled | Poort staat uit. |

## Keuze tussen gelijke paden

1. Laagste root path cost.
2. Laagste Bridge ID van de zendende switch.
3. Laagste poortprioriteit van de zendende poort (standaard 128).
4. Laagste poortnummer.

## Standaard padkosten (korte methode)

| Snelheid | Kosten |
|---|---|
| 10 Mbit/s | 100 |
| 100 Mbit/s | 19 |
| 1 Gbit/s | 4 |
| 10 Gbit/s | 2 |

> [!VERIFIEER] Er bestaat ook een lange kostenmethode (`spanning-tree pathcost method long`) met andere getallen. Controleer welke methode actief is op jouw platform.

## Poortstatussen en timers

Klassiek STP (802.1D): blocking, listening (15 s), learning (15 s), forwarding. Een poort doet er daardoor ongeveer 30 tot 50 seconden over om te gaan forwarden. Standaardtimers: hello 2 s, forward delay 15 s, max age 20 s.

Rapid STP (802.1w) kent discarding, learning en forwarding en bereikt convergentie meestal in enkele seconden via een handshakemechanisme op point-to-point-links.

## Varianten op Cisco

| Variant | Eigenschap |
|---|---|
| PVST+ | Een spanning-tree-instantie per VLAN, gebaseerd op 802.1D. |
| Rapid-PVST+ | Een instantie per VLAN, gebaseerd op 802.1w. Aanbevolen waar ondersteund. |
| MST | Een kleiner aantal instanties waaraan VLAN's worden gekoppeld. |

## Wat kan er misgaan

- Een onbedoelde root bridge aan de rand van het netwerk, waardoor verkeer een omweg maakt.
- Een lus buiten STP om, bijvoorbeeld een onbeheerde switch met een kabel naar zichzelf, terwijl STP is uitgeschakeld of BPDU's worden gefilterd.
- De forward delay verlagen om sneller te zijn: dit kan lussen veroorzaken.

## Controle achteraf

```cisco safe
show spanning-tree summary
show spanning-tree root
show spanning-tree vlan 10
```

---
id: cisco-stp-rapid-pvst-configureren
title: Cisco Rapid-PVST+ inschakelen en controleren
category: cisco
subcategory: STP
description: Stap-voor-stap uitleg om een switch op Rapid-PVST+ te zetten, de spanning-tree-modus consistent te maken in het hele netwerk en het resultaat te controleren met show spanning-tree.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: spanning-tree mode rapid-pvst; standaardmodus per platform controleren
difficulty: gemiddeld
tech: [Cisco IOS, STP, RSTP]
tags: [cisco, rapid-pvst, rstp, spanning-tree mode, pvst, rapid pvst+, snelle convergentie, show spanning-tree summary, link-type, point-to-point, edge port, stp modus wijzigen, migratie]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-stp-concept-uitleg, cisco-stp-root-bridge-instellen, cisco-stp-portfast-bpduguard, cisco-show-spanning-tree-lezen, cisco-stp-troubleshooting-topology-changes]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Rapid-PVST+ herstelt na een linkstoring in seconden in plaats van tientallen seconden. Het is compatibel met PVST+, maar dan valt een deel van het netwerk terug op het tragere 802.1D-gedrag.

## Wanneer gebruik je dit?

- Bij een nieuw netwerk of een herinrichting.
- Bij migratie van PVST+ naar een snellere variant.
- Bij het onderzoeken waarom herstel na een kabelstoring lang duurt.

## Stap 1: huidige modus bepalen

```cisco safe
show spanning-tree summary
show spanning-tree vlan 10
```

In `show spanning-tree summary` staat bijvoorbeeld `Switch is in rapid-pvst mode` of `Switch is in pvst mode`. In de VLAN-uitvoer toont `Spanning tree enabled protocol rstp` dat Rapid-PVST+ draait en `ieee` dat PVST+ draait.

## Stap 2: modus wijzigen

```cisco change
configure terminal
spanning-tree mode rapid-pvst
end
```

> [!LET OP] Het wisselen van modus kan korte onderbrekingen veroorzaken omdat STP opnieuw convergeert. Doe het in een onderhoudsvenster, kies een vaste volgorde (bijvoorbeeld van de rand naar de core) en houd die aan.

## Stap 3: poorttypen goed zetten

- Poorten naar eindapparaten (access) krijgen PortFast zodat ze direct forwarden. Zie het artikel over PortFast en BPDU Guard.
- Switch-naar-switch-links zijn meestal point-to-point full duplex. Rapid STP bepaalt dit automatisch op basis van duplex. Bij halve duplex stel je het zo nodig in:

```cisco change
configure terminal
interface GigabitEthernet0/24
 spanning-tree link-type point-to-point
end
```

## Voorbeelduitvoer

```text output
Switch# show spanning-tree vlan 10

VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    24586
             Address     aabb.cc00.0100
             This bridge is the root
             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec

  Bridge ID  Priority    24586  (priority 24576 sys-id-ext 10)
             Address     aabb.cc00.0100
             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec
             Aging Time  300 sec

Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- --------------------------------
Gi0/1               Desg FWD 4         128.1    P2p
Gi0/2               Desg FWD 4         128.2    P2p
```

Dit is een voorbeeld; adressen en getallen verschillen per netwerk.

## Veelvoorkomende fouten

- Alleen een deel van de switches omzetten. Rapid-PVST+ en PVST+ werken samen, maar de snelle convergentie geldt alleen waar beide kanten Rapid draaien.
- Geen PortFast op access-poorten: de poort wacht dan op het handshakeproces en duurt langer.
- Een link als `shared` laten staan terwijl het point-to-point is, waardoor Rapid het snelle mechanisme niet gebruikt.

## Controle achteraf

```cisco safe
show spanning-tree summary
show spanning-tree root
show spanning-tree detail | include occurr|from|executing
```

Het laatste commando laat zien wanneer en vanaf welke poort de laatste topologiewijziging kwam.

---
id: cisco-stp-root-bridge-instellen
title: Cisco STP: root bridge instellen met priority en root primary
category: cisco
subcategory: STP
description: Hoe je zelf bepaalt welke switch de root bridge is: spanning-tree vlan root primary en secondary versus een vaste priority, met controle en de valkuil van een onbedoelde root.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Syntaxis spanning-tree vlan <lijst> root primary|secondary en priority; berekende waarden kunnen per versie verschillen
difficulty: gemiddeld
tech: [Cisco IOS, STP]
tags: [cisco, stp, root bridge, spanning-tree vlan root primary, root secondary, priority, bridge priority, root kiezen, core switch, distributie, show spanning-tree root, onbedoelde root, 4096, 24576, 28672]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-stp-concept-uitleg, cisco-stp-rapid-pvst-configureren, cisco-stp-pvst-loadbalancing-per-vlan, cisco-show-spanning-tree-lezen, cisco-stp-rootguard-loopguard]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De root bridge hoort op een bewuste plek te staan, meestal een core- of distributieswitch met voldoende capaciteit en een korte weg naar alle andere switches. Laat je dit aan de standaardwaarden over, dan wint de switch met het laagste MAC-adres en dat is vaak de oudste.

## Wanneer gebruik je dit?

- Bij het inrichten van een nieuw netwerk met meerdere switches.
- Als `show spanning-tree root` een onverwachte switch als root toont.
- Voor je een extra switch of een gebouw toevoegt.

## Methode 1: root primary en secondary

```cisco change
configure terminal
spanning-tree vlan 1,10,20,99 root primary
end
```

Op de reserve-root:

```cisco change
configure terminal
spanning-tree vlan 1,10,20,99 root secondary
end
```

- `root primary` stelt de priority van de switch lager dan die van de huidige root, bijvoorbeeld 24576 of een lagere waarde. De switch rekent dit eenmalig uit en slaat het resultaat als gewone priority op.
- `root secondary` zet de priority op een vaste, middelhoge waarde (meestal 28672).
- Wordt later een switch met een nog lagere priority aangesloten, dan past `root primary` zich niet opnieuw aan. Controleer dus na wijzigingen.

> [!VERIFIEER] De exacte waarden die `root primary` kiest (24576 of lager) hangen van de versie af. Lees de uitkomst terug met `show running-config | include spanning-tree vlan`.

## Methode 2: vaste priority

```cisco change
configure terminal
spanning-tree vlan 1,10,20,99 priority 4096
end
```

- De priority is een veelvoud van 4096 (0, 4096, 8192, ... 61440).
- Kies voor de primaire root een lage waarde (bijvoorbeeld 4096) en voor de secundaire een iets hogere (bijvoorbeeld 8192). Dan is het resultaat voorspelbaar en onafhankelijk van wat andere switches doen.
- Een nieuw aangesloten switch met een nog lagere priority kan de root alsnog overnemen. Combineer de vaste priority daarom met Root Guard op poorten richting de rand.

## Voorbeelduitvoer

```text output
Switch# show spanning-tree root
                                        Root    Hello Max Fwd
Vlan                   Root ID          Cost    Time  Age Dly  Root Port
---------------- -------------------- --------- ----- --- ---  ------------
VLAN0010         4106 aabb.cc00.0100          0     2   20  15
VLAN0020         4116 aabb.cc00.0100          0     2   20  15
```

Dit is een voorbeeld. Een lege `Root Port` en kosten 0 betekenen dat deze switch zelf de root is.

## Veelvoorkomende fouten

- Alleen VLAN 1 instellen terwijl de gebruikers in VLAN 10 en 20 zitten. Bij PVST+ en Rapid-PVST+ is de root per VLAN.
- De root op een poortzwakke edge-switch laten belanden omdat niemand de priority instelde.
- Zowel `root primary` als een andere switch met een lagere vaste priority: de laagste priority wint altijd.
- Een priority invoeren die geen veelvoud van 4096 is: de switch weigert dit.

## Controle achteraf

```cisco safe
show spanning-tree root
show spanning-tree vlan 10
show running-config | include spanning-tree
```

---
id: cisco-stp-pvst-loadbalancing-per-vlan
title: Cisco STP: verkeer verdelen met een andere root per VLAN
category: cisco
subcategory: STP
description: Hoe je bij PVST+ of Rapid-PVST+ de rootrol verdeelt over twee distributieswitches zodat beide uplinks verkeer dragen, met een voorbeeld en controle.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Per-VLAN spanning tree; bij MST geldt dit per instantie
difficulty: gevorderd
tech: [Cisco IOS, STP]
tags: [cisco, stp, pvst+, rapid-pvst, load balancing, loadbalancing, root per vlan, twee distributieswitches, uplinks, blocked uplink, geblokkeerde poort, redundantie, even vlans, oneven vlans, bandbreedte]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [cisco-stp-root-bridge-instellen, cisco-stp-concept-uitleg, cisco-stp-pathcost-poortprioriteit, cisco-show-spanning-tree-lezen]
rights: Privileged EXEC en global configuration op de distributieswitches
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een access-switch met twee uplinks naar twee distributieswitches blokkeert met Spanning Tree altijd een van die uplinks per VLAN. Als beide distributieswitches voor alle VLAN's dezelfde root zijn, blijft een uplink ongebruikt. Met een andere root per groep VLAN's draagt elke uplink verkeer en blijft de andere reserve.

## Voorbeeld

Twee distributieswitches `DS1` en `DS2`, VLAN 10 en 20. DS1 is root voor VLAN 10 en reserve voor VLAN 20; DS2 andersom.

Op `DS1`:

```cisco change
configure terminal
spanning-tree vlan 10 priority 4096
spanning-tree vlan 20 priority 8192
end
```

Op `DS2`:

```cisco change
configure terminal
spanning-tree vlan 10 priority 8192
spanning-tree vlan 20 priority 4096
end
```

Gevolg: de access-switch kiest per VLAN de uplink met het laagste pad naar de root. Voor VLAN 10 is dat de uplink naar DS1, voor VLAN 20 die naar DS2. De andere uplink is per VLAN alternate of blocking.

## Voorbeelduitvoer op de access-switch

```text output
Switch# show spanning-tree vlan 10 | begin Interface
Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- ------------------
Gi0/1               Root FWD 4         128.1    P2p
Gi0/2               Altn BLK 4         128.2    P2p
```

Voor VLAN 20 is de rolverdeling omgekeerd. Dit is een voorbeeld.

## Let op

- Beide uplinks moeten trunks zijn die alle betrokken VLAN's doorlaten (`switchport trunk allowed vlan`). Anders klopt de verdeling niet.
- Bij een storing van een distributieswitch neemt de andere beide rollen over; dimensioneer de uplinks daarop.
- Combineer dit met HSRP of een ander first-hop-redundantieprotocol waarvan de actieve router per VLAN meeloopt met de root, anders loopt verkeer via een omweg tussen de distributieswitches.

## Veelvoorkomende fouten

- Prioriteiten alleen op een van de switches zetten.
- Vergeten dat een VLAN dat niet op de trunk is toegestaan geen deel uitmaakt van de spanning tree van die link.
- Aannemen dat blocking poorten defect zijn. Een geblokkeerde alternate poort is normaal en staat klaar voor failover.

## Controle achteraf

```cisco safe
show spanning-tree vlan 10
show spanning-tree vlan 20
show spanning-tree root
```

---
id: cisco-stp-portfast-bpduguard
title: Cisco STP: PortFast en BPDU Guard op access-poorten
category: cisco
subcategory: STP
description: Hoe je PortFast en BPDU Guard instelt op poorten naar eindapparaten, het verschil tussen per poort en globaal, wat er gebeurt bij een BPDU op zo'n poort en hoe je herstelt.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: spanning-tree portfast, bpduguard enable en de globale varianten
difficulty: beginner
tech: [Cisco IOS, STP]
tags: [cisco, portfast, bpdu guard, bpduguard, spanning-tree portfast default, edge port, access poort, err-disabled, pc, printer, access point, onbeheerde switch, lus, loop, stp bescherming, %spantree-2-block_bpduguard]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-stp-concept-uitleg, cisco-stp-rootguard-loopguard, cisco-errdisable-herstel-recovery, cisco-access-poort-sjabloon, cisco-switch-hardening]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een poort naar een pc of printer hoeft niet te wachten op Spanning Tree. **PortFast** zet zo'n poort direct in forwarding. **BPDU Guard** zet de poort in err-disabled als er toch een BPDU binnenkomt, bijvoorbeeld omdat iemand er een switch aan hangt. Samen voorkomen ze trage DHCP-start en onbedoelde lussen.

## Per poort instellen

```cisco change
configure terminal
interface range GigabitEthernet0/1 - 20
 switchport mode access
 spanning-tree portfast
 spanning-tree bpduguard enable
end
```

## Globaal instellen

```cisco change
configure terminal
spanning-tree portfast default
spanning-tree portfast bpduguard default
end
```

- `spanning-tree portfast default` activeert PortFast op alle access-poorten (poorten in access-modus). Trunks krijgen het niet.
- `spanning-tree portfast bpduguard default` activeert BPDU Guard op alle poorten waar PortFast actief is.
- Wil je een uitzondering, dan zet je op die poort `spanning-tree portfast disable` of `spanning-tree bpduguard disable`.

> [!LET OP] Zet PortFast nooit op een poort naar een andere switch. Daar ontstaat dan een tijdelijke lus voordat STP ingrijpt. Gebruik `spanning-tree portfast trunk` alleen bewust, bijvoorbeeld bij een server met meerdere VLAN's.

## Wat zie je als BPDU Guard toeslaat

```text output
%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port Gi0/5 with BPDU Guard enabled. Disabling port.
%PM-4-ERR_DISABLE: bpduguard error detected on Gi0/5, putting Gi0/5 in err-disable state
```

Dit zijn voorbeeldregels; de exacte tekst kan per versie verschillen. De poort staat daarna in `err-disabled`.

## Herstellen

1. Zoek en verwijder de oorzaak (onbeheerde switch, verkeerde kabel).
2. Zet de poort handmatig terug:

```cisco change
configure terminal
interface GigabitEthernet0/5
 shutdown
 no shutdown
end
```

3. Of laat de switch automatisch herstellen. Zie het artikel over err-disable recovery.

## Veelvoorkomende fouten

- PortFast op een trunk naar een andere switch zetten.
- BPDU Guard weglaten, waardoor een aangesloten switch toch de root kan worden.
- Een IP-telefoon met doorgelust pc zien als twee apparaten: dit is geen probleem, tenzij de telefoon zelf BPDU's doorgeeft. Controleer dit voor je op grote schaal uitrolt.
- Aannemen dat `spanning-tree portfast default` ook trunks raakt. Dat is niet zo.

## Controle achteraf

```cisco safe
show spanning-tree interface GigabitEthernet0/5 portfast
show spanning-tree summary
show interfaces status err-disabled
```

---
id: cisco-stp-rootguard-loopguard
title: Cisco STP: Root Guard en Loop Guard
category: cisco
subcategory: STP
description: Wanneer en hoe je Root Guard en Loop Guard gebruikt om de spanning-tree-topologie te beschermen tegen een onbedoelde root of een eenrichtingslink, met voorbeeld en herstel.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: spanning-tree guard root en spanning-tree guard loop; globaal spanning-tree loopguard default
difficulty: gevorderd
tech: [Cisco IOS, STP]
tags: [cisco, root guard, loop guard, spanning-tree guard root, spanning-tree guard loop, loopguard default, root-inconsistent, loop-inconsistent, stp bescherming, onbedoelde root, eenrichtingslink, unidirectional link, show spanning-tree inconsistentports]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-stp-concept-uitleg, cisco-stp-portfast-bpduguard, cisco-stp-root-bridge-instellen, cisco-udld-configuratie, cisco-stp-troubleshooting-topology-changes]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

**Root Guard** voorkomt dat een poort een superieure BPDU accepteert en daardoor de root bridge verandert. **Loop Guard** voorkomt dat een poort naar forwarding gaat als hij ineens geen BPDU's meer ontvangt, wat bij een eenrichtingslink een lus kan veroorzaken.

## Root Guard

Gebruik het op poorten waarachter nooit een root hoort te zitten, bijvoorbeeld de downlinks van de distributielaag naar de access-laag.

```cisco change
configure terminal
interface GigabitEthernet0/10
 spanning-tree guard root
end
```

Ontvangt de poort een betere (lagere) BPDU, dan gaat de poort in `root-inconsistent` en stopt het verkeer in dat VLAN op die poort. Zodra de betere BPDU's wegblijven, herstelt de poort vanzelf.

```text output
%SPANTREE-2-ROOTGUARD_BLOCK: Root guard blocking port GigabitEthernet0/10 on VLAN0010.
```

Dit is een voorbeeldregel; de tekst kan per versie verschillen.

## Loop Guard

Gebruik het op poorten die als root port of alternate port dienen op point-to-point-links tussen switches.

```cisco change
configure terminal
spanning-tree loopguard default
end
```

Of per poort:

```cisco change
configure terminal
interface GigabitEthernet0/24
 spanning-tree guard loop
end
```

Als de poort geen BPDU's meer ontvangt, gaat hij in `loop-inconsistent` in plaats van naar forwarding. Zodra BPDU's terugkomen, herstelt hij zelf.

## Verschillen in een oogopslag

| | Root Guard | Loop Guard |
|---|---|---|
| Beschermt tegen | Onbedoelde of kwaadwillende root | Verlies van BPDU's door eenrichtingslink |
| Typische plek | Poorten richting de rand | Uplinks tussen switches |
| Reageert op | Superieure BPDU | Wegblijven van BPDU's |
| Toestand | root-inconsistent | loop-inconsistent |

> [!LET OP] Zet Root Guard en Loop Guard niet beide op dezelfde poort. Ze beschermen tegen tegengestelde situaties.

> [!VERIFIEER] Gedrag en beschikbaarheid van Loop Guard samen met PortFast of bepaalde poorttypen verschilt per platform. Lees de documentatie van jouw model.

## Veelvoorkomende fouten

- Root Guard op een poort richting de echte root zetten: de poort blokkeert dan permanent.
- Loop Guard op een designated poort verwachten dat hij daar werkt; hij hoort op root- en alternate-poorten.
- Een `*_inconsistent` toestand aanzien voor een kabeldefect.

## Controle achteraf

```cisco safe
show spanning-tree inconsistentports
show spanning-tree summary
show spanning-tree interface GigabitEthernet0/10 detail
```

---
id: cisco-stp-pathcost-poortprioriteit
title: Cisco STP: padkosten en poortprioriteit aanpassen
category: cisco
subcategory: STP
description: Hoe je met spanning-tree cost en port-priority bepaalt welk pad Spanning Tree kiest wanneer je twee even goede uplinks hebt, en waarom je de kosten zelden hoeft te veranderen.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: spanning-tree vlan <n> cost en port-priority; korte versus lange padkostenmethode per platform
difficulty: gevorderd
tech: [Cisco IOS, STP]
tags: [cisco, stp, path cost, padkosten, port priority, poortprioriteit, spanning-tree cost, spanning-tree port-priority, root port kiezen, pathcost method long, uplink voorkeur, 128, tie-break]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-stp-concept-uitleg, cisco-stp-pvst-loadbalancing-per-vlan, cisco-show-spanning-tree-lezen, cisco-etherchannel-lacp-configuratie]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Spanning Tree kiest de root port op de laagste totale padkosten naar de root. Zijn die gelijk, dan beslissen achtereenvolgens de Bridge ID van de zendende switch, de poortprioriteit van de zendende poort en het poortnummer. Met `cost` en `port-priority` stuur je die keuze.

## Wanneer gebruik je dit?

- Een snellere uplink moet voorkeur krijgen boven een tragere.
- Twee gelijke uplinks naar dezelfde buur: je wilt bepalen welke actief is.
- Je wilt per VLAN een andere voorkeursuplink (zie ook de load-balancing met een andere root per VLAN).

## Padkosten per poort

```cisco change
configure terminal
interface GigabitEthernet0/1
 spanning-tree cost 10
interface GigabitEthernet0/2
 spanning-tree vlan 20 cost 5
end
```

- `spanning-tree cost <n>` geldt voor alle VLAN's op de poort. Met `spanning-tree vlan <vlan> cost <n>` stel je het per VLAN in.
- Lagere kosten zijn aantrekkelijker.

## Poortprioriteit op de zendende kant

```cisco change
configure terminal
interface GigabitEthernet0/1
 spanning-tree port-priority 64
end
```

- De standaard is 128; het bereik loopt in stappen van 16 (0 tot 240).
- De poortprioriteit wordt op de **zendende** switch ingesteld. Voor de ontvangende switch ziet het eruit als een voorkeur voor een van de twee binnenkomende links.

## Voorbeelduitvoer

```text output
Switch# show spanning-tree interface GigabitEthernet0/1
Vlan             Role Sts Cost      Prio.Nbr Type
---------------- ---- --- --------- -------- --------------------------------
VLAN0010         Root FWD 10        64.1     P2p
```

Dit is een voorbeeld; getallen verschillen per configuratie.

## Veelvoorkomende fouten

- De poortprioriteit op de ontvangende switch instellen terwijl de zendende switch bepaalt.
- Kosten aanpassen zonder te weten welke methode (kort of lang) actief is. Vergelijk altijd met de waarden in `show spanning-tree`.
- Kosten per poort verhogen op een EtherChannel-lid in plaats van op de port-channel-interface.
- Veel poorten met afwijkende kosten: het netwerk wordt onoverzichtelijk. Pas het aan op een paar plekken en documenteer het.

## Controle achteraf

```cisco safe
show spanning-tree vlan 10
show spanning-tree interface GigabitEthernet0/1 detail
```

---
id: cisco-stp-troubleshooting-topology-changes
title: Cisco STP troubleshooting: topologiewijzigingen en instabiele root
category: cisco
subcategory: STP
description: Diagnosepad voor een onrustig Spanning Tree: veel topology changes, wisselende root, MAC-tabel die steeds leegloopt en trage netwerkprestaties, met de show-opdrachten om de bron te vinden.
kind: troubleshooting
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: show spanning-tree detail, inconsistentports en logmeldingen kunnen per versie verschillen
difficulty: gevorderd
tech: [Cisco IOS, STP]
tags: [cisco, stp, topology change, tcn, topologiewijziging, root bridge wisselt, mac flapping, broadcast storm, trage prestaties, show spanning-tree detail, show spanning-tree inconsistentports, portfast ontbreekt, flappende poort, stp troubleshooting, loop, diagnose]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-stp-concept-uitleg, cisco-stp-portfast-bpduguard, cisco-stp-rootguard-loopguard, cisco-mac-flapping-diagnose, cisco-l2-troubleshooting-diagnosepad, cisco-show-spanning-tree-lezen]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptomen

- Het netwerk wordt periodiek traag of valt kort weg.
- Switchlampjes knipperen gelijktijdig en snel (mogelijke broadcast storm).
- De MAC-adrestabel loopt vaak leeg, waardoor verkeer als unknown unicast overal heen gaat.
- `show spanning-tree` toont wisselende rootgegevens.

## Stap 1: wat is de root en wanneer was de laatste wijziging?

```cisco safe
show spanning-tree root
show spanning-tree vlan 10 detail | include occurr|from|is exec|changes
```

In de detailuitvoer staan het aantal topology changes, hoeveel seconden geleden de laatste was en op welke poort die binnenkwam (`from <poort>`).

## Stap 2: volg de bron

Elke switch geeft een topologiewijziging door aan de root. Zoek de poort in het veld `from` en ga naar de switch aan het andere eind. Herhaal tot je de switch vindt waarvan de poort zelf de wijziging veroorzaakt.

Veelvoorkomende bronnen:

- Een flappende poort (kabel, SFP, apparaat dat steeds opstart).
- Een access-poort zonder PortFast: zonder PortFast zorgt elke aan- of uitschakeling van een pc voor een topologiewijziging.
- Een onbeheerde switch of een lus in een kantoor.

```cisco safe
show logging | include UPDOWN|SPANTREE|MACFLAP
show interfaces status
```

## Stap 3: bescherming controleren

```cisco safe
show spanning-tree inconsistentports
show spanning-tree summary
```

Staan er poorten in `root-inconsistent` of `loop-inconsistent`, dan werken de beschermingen en is er een afwijking in de topologie.

## Stap 4: herstel

- Zet PortFast en BPDU Guard op access-poorten.
- Repareer of vervang kabel of SFP bij een flappende link.
- Bij een lus: koppel de verdachte kabel los of zet de poort uit.

```cisco change
configure terminal
interface GigabitEthernet0/12
 shutdown
end
```

> [!WAARSCHUWING] Een poort uitzetten in een productienetwerk raakt de aangesloten gebruikers. Controleer eerst wat eraan hangt met `show cdp neighbors` of `show mac address-table interface GigabitEthernet0/12`.

## Voorbeeldregels in het log

```text output
%LINK-3-UPDOWN: Interface GigabitEthernet0/12, changed state to down
%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/12, changed state to down
```

Dit zijn voorbeeldregels in de gangbare vorm.

## Veelvoorkomende fouten

- De hele spanning tree opnieuw ontwerpen terwijl een enkele flappende poort de oorzaak is.
- Alleen kijken naar de root en niet naar het veld `from` in de detailuitvoer.
- Troubleshooten zonder alle VLAN's te bekijken: STP draait per VLAN.

## Controle achteraf

```cisco safe
show spanning-tree summary
show spanning-tree vlan 10 detail | include occurr|from|is exec|changes
show interfaces counters errors
```

De teller voor topology changes moet na het herstel niet meer snel oplopen.

---
id: cisco-mst-concept-configuratie
title: Cisco MST (Multiple Spanning Tree): concept en basisconfiguratie
category: cisco
subcategory: STP
description: Uitleg en voorbeeldconfiguratie van MST (802.1s) op Catalyst-switches: regio, naam, revisie, instanties met VLAN-koppeling, het verschil met Rapid-PVST+ en de valkuil van een afwijkende regio.
kind: concept
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: IEEE 802.1s; spanning-tree mode mst en spanning-tree mst configuration
difficulty: gevorderd
tech: [Cisco IOS, MST]
tags: [cisco, mst, mstp, multiple spanning tree, 802.1s, spanning-tree mst configuration, instance, region, regio, revision, mst0, cist, vlan mapping, schaalbaarheid, show spanning-tree mst, boundary port]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-stp-concept-uitleg, cisco-stp-rapid-pvst-configureren, cisco-stp-pvst-loadbalancing-per-vlan, cisco-show-spanning-tree-lezen]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: IEEE 802.1s (Multiple Spanning Trees) | https://www.ieee802.org/1/ | general | niet live gecontroleerd (2026-12)
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij Rapid-PVST+ draait per VLAN een aparte spanning-tree-instantie. Bij honderden VLAN's belast dat de processor van de switch. **MST** koppelt meerdere VLAN's aan een klein aantal instanties en draait dus veel minder spanning-trees. Je krijgt nog steeds de mogelijkheid om het verkeer te verdelen, maar per groep VLAN's.

## Hoe het werkt

- Alle switches met dezelfde **regionaam**, dezelfde **revisie** en dezelfde **VLAN-naar-instantie-koppeling** vormen een MST-regio.
- Instantie 0 (IST/CIST) bestaat altijd. VLAN's die je niet aan een andere instantie koppelt, horen daarbij.
- Een afwijking in naam, revisie of koppeling zorgt dat de switch aan de rand van een andere regio staat. Dat leidt tot onverwachte blocking.

## Basisconfiguratie

Gebruik op alle switches van de regio exact dezelfde waarden:

```cisco change
configure terminal
spanning-tree mode mst
spanning-tree mst configuration
 name REGIO-KANTOOR
 revision 1
 instance 1 vlan 10,20
 instance 2 vlan 30,40
exit
spanning-tree mst 1 priority 4096
spanning-tree mst 2 priority 8192
end
```

Op de tweede distributieswitch zet je de priority andersom (instantie 1: 8192, instantie 2: 4096) om verkeer te verdelen.

> [!LET OP] Wissel de spanning-tree-modus alleen in een onderhoudsvenster. Het opnieuw converteren naar MST kan het netwerk kortstondig onderbreken.

## Voorbeelduitvoer

```text output
Switch# show spanning-tree mst configuration
Name      [REGIO-KANTOOR]
Revision  1     Instances configured 3

Instance  Vlans mapped
--------  ---------------------------------------------------------------------
0         1-9,11-19,21-29,31-39,41-4094
1         10,20
2         30,40
```

Dit is een voorbeeld; de weergave kan per platform iets afwijken.

## Veelvoorkomende fouten

- Naam of revisie verschilt op een switch: die switch zit in een eigen regio en convergeert apart.
- VLAN's niet aan een instantie koppelen en verbaasd zijn dat ze in instantie 0 vallen.
- MST combineren met Rapid-PVST+ in een netwerk zonder te weten dat de grens zich als een enkele brug gedraagt.
- Een VLAN aanmaken zonder het aan een instantie te koppelen.

## Controle achteraf

```cisco safe
show spanning-tree mst configuration
show spanning-tree mst
show spanning-tree summary
```

---
id: cisco-udld-configuratie
title: Cisco UDLD: eenrichtingslinks detecteren
category: cisco
subcategory: STP
description: Wat UDLD doet, het verschil tussen normale en aggressive modus, hoe je het inschakelt en wat je ziet bij een eenrichtingslink, met aandacht voor platformverschillen.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches); standaardgedrag per poorttype en platform
version: udld enable, udld aggressive en udld port; exacte standaardwaarden per platform controleren
difficulty: gevorderd
tech: [Cisco IOS, UDLD]
tags: [cisco, udld, unidirectional link detection, eenrichtingslink, glasvezel, fiber, udld aggressive, udld enable, udld port, show udld, udld reset, err-disable, stp lus, sfp, tx rx]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-stp-rootguard-loopguard, cisco-stp-concept-uitleg, cisco-errdisable-herstel-recovery, cisco-show-interfaces-status-lezen]
rights: Privileged EXEC en global configuration
status: unverified
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij glasvezel kan een van de twee vezels uitvallen terwijl de andere kant nog licht ziet. De link lijkt dan nog `up` aan een kant, maar verkeer gaat maar één richting op. Voor Spanning Tree kan dat een lus veroorzaken omdat de poort geen BPDU's meer ontvangt maar wel blijft zenden. **UDLD** (UniDirectional Link Detection) detecteert dit door met de buur te controleren of beide richtingen werken.

> [!VERIFIEER] Welke poorten UDLD standaard aan hebben, welke syntax werkt en hoe de melding eruitziet, verschilt per platform en IOS-versie. Controleer in de documentatie van jouw model voordat je dit uitrolt.

## Modi

| Modus | Gedrag |
|---|---|
| Normal | Detecteert en meldt de eenrichtingslink; zet de poort in de meeste gevallen niet automatisch uit. |
| Aggressive | Probeert opnieuw te verbinden en zet de poort in err-disabled als de buur niet meer antwoordt. |

## Inschakelen

Globaal voor glasvezelpoorten:

```cisco change
configure terminal
udld enable
end
```

Aggressive globaal:

```cisco change
configure terminal
udld aggressive
end
```

Per poort (ook voor koperpoorten):

```cisco change
configure terminal
interface GigabitEthernet0/24
 udld port aggressive
end
```

- UDLD moet aan beide kanten van de link aanstaan.
- Gebruik het op uplinks tussen switches. Op access-poorten naar eindapparaten heeft het geen nut.

## Controleren en herstellen

```cisco safe
show udld
show udld GigabitEthernet0/24
```

Een poort die door UDLD in err-disabled is gezet, herstel je pas na reparatie van de oorzaak:

```cisco change
configure terminal
interface GigabitEthernet0/24
 shutdown
 no shutdown
end
```

Of voor alle poorten in een UDLD-err-disable met één opdracht (privileged EXEC):

```cisco change
udld reset
```

## Voorbeeld van een melding

```text output
%UDLD-4-UDLD_PORT_DISABLED: UDLD disabled interface Gi0/24, aggressive mode failure detected
%PM-4-ERR_DISABLE: udld error detected on Gi0/24, putting Gi0/24 in err-disable state
```

Dit is een voorbeeld; de exacte tekst kan afwijken.

## Veelvoorkomende fouten

- UDLD maar aan een kant inschakelen.
- De oorzaak (vezel, SFP, patchkabel verwisseld) niet herstellen en de poort telkens terugzetten.
- Alleen vertrouwen op UDLD: gebruik Loop Guard of Rapid-PVST+ als aanvullende bescherming.

## Controle achteraf

```cisco safe
show udld neighbors
show interfaces status err-disabled
```

---
id: cisco-etherchannel-pagp-statisch
title: Cisco EtherChannel: PAgP en statisch (on) naast LACP
category: cisco
subcategory: EtherChannel
description: Overzicht van de drie manieren om een EtherChannel te vormen op Cisco-switches (LACP, PAgP en statisch on), welke modi samen werken, hoe je ze configureert en wanneer je welke kiest.
kind: reference
platform: Cisco IOS en IOS XE (Catalyst-switches); PAgP is Cisco-eigen
version: channel-group <n> mode active|passive|desirable|auto|on
difficulty: gemiddeld
tech: [Cisco IOS, EtherChannel, LACP, PAgP]
tags: [cisco, etherchannel, port-channel, pagp, lacp, channel-group, mode on, desirable, auto, active, passive, statisch, link aggregation, bundel, lag, show etherchannel summary, channel-protocol]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-etherchannel-lacp-configuratie, cisco-etherchannel-troubleshooting-mismatch, cisco-etherchannel-load-balancing, cisco-show-vlan-trunk-status]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een EtherChannel bundelt meerdere fysieke links tot een logische link (port-channel). Je krijgt meer bandbreedte en redundantie en Spanning Tree ziet de bundel als een link. Er zijn drie manieren om de bundel te vormen.

## Protocollen en modi

| Protocol | Modi | Opmerking |
|---|---|---|
| LACP (IEEE 802.3ad/802.1AX) | `active`, `passive` | Open standaard, werkt met andere merken. |
| PAgP | `desirable`, `auto` | Cisco-eigen. |
| Statisch | `on` | Geen onderhandeling; beide kanten moeten `on` zijn. |

## Welke combinaties vormen een kanaal?

| Kant A | Kant B | Resultaat |
|---|---|---|
| `active` | `active` of `passive` | Kanaal (LACP) |
| `passive` | `passive` | Geen kanaal |
| `desirable` | `desirable` of `auto` | Kanaal (PAgP) |
| `auto` | `auto` | Geen kanaal |
| `on` | `on` | Kanaal (statisch) |
| `on` | `active`, `passive`, `desirable` of `auto` | Geen kanaal; kan zelfs problemen geven |

LACP en PAgP werken niet met elkaar samen.

## Configuratievoorbeelden

LACP (aanbevolen waar mogelijk):

```cisco change
configure terminal
interface range GigabitEthernet0/1 - 2
 channel-protocol lacp
 channel-group 1 mode active
exit
interface Port-channel1
 switchport mode trunk
end
```

PAgP:

```cisco change
configure terminal
interface range GigabitEthernet0/3 - 4
 channel-protocol pagp
 channel-group 2 mode desirable
end
```

Statisch:

```cisco change
configure terminal
interface range GigabitEthernet0/5 - 6
 channel-group 3 mode on
end
```

- Stel de gemeenschappelijke eigenschappen (switchport-modus, toegestane VLAN's, native VLAN) bij voorkeur in op de `Port-channel`-interface. Die waarden worden naar de leden overgenomen.
- Alle leden moeten dezelfde snelheid, duplex en switchport-modus hebben.

> [!LET OP] Bij `mode on` is er geen controle op de configuratie van de buur. Een fout aan een kant kan een lus veroorzaken. Gebruik waar mogelijk LACP.

## Controleren

```cisco safe
show etherchannel summary
show etherchannel port-channel
show lacp neighbor
show pagp neighbor
```

## Wanneer welk protocol?

- Met andere merken switches of servers: LACP.
- Alleen Cisco, geen voorkeur: LACP is nu de gangbare keuze.
- Een apparaat dat geen onderhandeling spreekt (sommige oude systemen): `on`, met zorgvuldige controle.

## Controle achteraf

```cisco safe
show etherchannel summary
show interfaces trunk
show spanning-tree interface Port-channel1
```

---
id: cisco-etherchannel-troubleshooting-mismatch
title: Cisco EtherChannel troubleshooting: leden niet gebundeld en mismatch
category: cisco
subcategory: EtherChannel
description: Diagnose van een EtherChannel die niet wil bundelen of steeds uitvalt: lezen van show etherchannel summary (vlaggen P, I, s, D), instellingsmismatches tussen leden, protocolverschil en channel-misconfig.
kind: troubleshooting
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: show etherchannel summary, show etherchannel detail; meldingen per versie
difficulty: gevorderd
tech: [Cisco IOS, EtherChannel, LACP]
tags: [cisco, etherchannel, port-channel, show etherchannel summary, suspended, stand-alone, (s), (I), (P), (D), mismatch, channel-misconfig, lacp, pagp, speed duplex mismatch, allowed vlan mismatch, native vlan, err-disabled, bundelen mislukt]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-etherchannel-lacp-configuratie, cisco-etherchannel-pagp-statisch, cisco-etherchannel-load-balancing, cisco-show-vlan-trunk-status, cisco-errdisable-herstel-recovery, cisco-l2-troubleshooting-diagnosepad]
rights: Privileged EXEC; herstel vereist global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptomen

- De port-channel staat `down` of een lid blijft buiten de bundel.
- Het aantal actieve leden is kleiner dan verwacht, waardoor de bandbreedte tegenvalt.
- Meldingen over een misconfiguratie of een poort in err-disabled.

## Stap 1: lees de samenvatting

```cisco safe
show etherchannel summary
```

```text output
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        H - Hot-standby (LACP only)
        R - Layer3      S - Layer2
        U - in use      f - failed to allocate aggregator
        M - not in use, minimum links not met
        u - unsuitable for bundling
        w - waiting to be aggregated

Group  Port-channel  Protocol    Ports
------+-------------+-----------+----------------------------------------------
1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(s)
```

Dit is een voorbeeld. Betekenis van de vlaggen:

| Vlag | Betekenis |
|---|---|
| `P` | In de bundel |
| `s` | Suspended: de poort komt niet overeen met de rest of de buur |
| `I` | Stand-alone: werkt los, geen bundel |
| `D` | Down |
| `w` | Wacht nog op bundeling |
| `(SU)` | Layer 2 en in gebruik; `(RU)` is gerouteerd |

## Stap 2: vergelijk de leden

Alle leden moeten overeenkomen. Controleer op beide kanten:

```cisco safe
show running-config interface GigabitEthernet0/2
show interfaces GigabitEthernet0/2 status
show interfaces GigabitEthernet0/2 switchport
```

Veelvoorkomende afwijkingen: snelheid of duplex, access versus trunk, andere native VLAN, andere toegestane VLAN's, andere `channel-protocol`.

## Stap 3: controleer het protocol en de buur

```cisco safe
show etherchannel detail
show lacp neighbor
show lacp internal
show pagp neighbor
```

- Geen buur zichtbaar: de andere kant draait geen LACP of PAgP, een andere modus of de link tussen de twee gaat via een apparaat dat de berichten niet doorgeeft.
- `passive` aan beide kanten vormt geen bundel; zet minstens een kant op `active`.

## Stap 4: herstel

Maak de configuratie op beide kanten gelijk, bij voorkeur op de `Port-channel`-interface. Als een lid in een foute toestand blijft hangen, haal je het uit het kanaal en voeg je het opnieuw toe:

```cisco change
configure terminal
interface GigabitEthernet0/2
 no channel-group 1
 channel-group 1 mode active
end
```

> [!WAARSCHUWING] Door een lid tijdelijk uit het kanaal te halen, valt de capaciteit weg en kan de link zonder redundantie komen. Doe dit niet op het enige actieve lid van een uplink zonder console-toegang.

## Misconfiguratie in combinatie met STP

Heeft een kant `on` en de andere LACP, dan ontstaat een inconsistente situatie. Sommige switches zetten het kanaal dan in err-disabled (zie `channel-misconfig`). Herstel met de modi gelijk te maken en de poort daarna te resetten.

> [!VERIFIEER] De naam en melding van de misconfiguratiebeveiliging verschillen per platform. Controleer met `show errdisable detect` welke oorzaken actief zijn.

## Veelvoorkomende fouten

- Leden met een verschillende snelheid (bijvoorbeeld 1G en 10G) in een groep stoppen.
- Denken dat het channel-group-nummer aan beide kanten gelijk moet zijn. Het nummer heeft alleen lokaal betekenis; wel moeten de modi en eigenschappen passen.
- De trunkinstellingen alleen op de fysieke poorten wijzigen en niet op de port-channel.
- Een bundel over twee losse switches maken (zonder stack, VSS of vPC-achtig mechanisme).

## Controle achteraf

```cisco safe
show etherchannel summary
show interfaces Port-channel1 trunk
```

---
id: cisco-etherchannel-load-balancing
title: Cisco EtherChannel: load-balancing en hashmethode
category: cisco
subcategory: EtherChannel
description: Hoe een EtherChannel verkeer over de leden verdeelt, waarom een enkele stroom nooit meer bandbreedte krijgt dan een link, en hoe je de hashmethode instelt en controleert.
kind: reference
platform: Cisco IOS en IOS XE (Catalyst-switches); beschikbare hashopties verschillen per model
version: port-channel load-balance <methode>; show etherchannel load-balance
difficulty: gevorderd
tech: [Cisco IOS, EtherChannel]
tags: [cisco, etherchannel, load-balancing, port-channel load-balance, src-dst-ip, src-mac, dst-mac, src-dst-mac, hash, show etherchannel load-balance, scheve verdeling, een stroom, per flow, bandbreedte, uitleg]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-etherchannel-lacp-configuratie, cisco-etherchannel-pagp-statisch, cisco-etherchannel-troubleshooting-mismatch]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een EtherChannel van vier links van 1 Gbit/s is geen link van 4 Gbit/s voor een enkele verbinding. De switch kiest per **frame of stroom** een lid op basis van een hash over bepaalde velden. Zo blijven frames van dezelfde stroom op dezelfde link en komen ze in de juiste volgorde aan.

## Wat betekent dit voor je verwachtingen?

- Eén TCP-verbinding of een enkele bestandsoverdracht tussen twee hosts gebruikt een lid en haalt dus maximaal die snelheid.
- Veel verbindingen van veel hosts verdelen zich gemiddeld goed.
- Weinig adressen (bijvoorbeeld een router die al het verkeer als een bron-MAC aanbiedt) geven een scheve verdeling.

## Methode kiezen

```cisco change
configure terminal
port-channel load-balance src-dst-ip
end
```

Veelgebruikte opties (afhankelijk van platform): `src-mac`, `dst-mac`, `src-dst-mac`, `src-ip`, `dst-ip`, `src-dst-ip`, en bij sommige modellen opties met poortnummers.

> [!VERIFIEER] Welke methoden beschikbaar zijn, wat de standaard is en of de instelling globaal of per kanaal geldt, hangt van het platform af. Typ `port-channel load-balance ?` om de opties van jouw switch te zien.

Vuistregels:

- Verkeer naar een router of firewall: gebruik een methode op IP-adres; MAC-adres-gebaseerd verdeelt dan slecht omdat alle frames hetzelfde MAC hebben.
- Switch-naar-switch met veel clients: `src-dst-ip` of `src-dst-mac`.
- Wijs een methode toe die het verschil in verkeersvolume goed benadert; test het met `show interfaces` tellers per lid.

## Controleren

```cisco safe
show etherchannel load-balance
show interfaces GigabitEthernet0/1 | include rate
show interfaces GigabitEthernet0/2 | include rate
```

Vergelijk de input- en outputrate van de leden. Een groot verschil wijst op een slechte hashkeuze of op een enkele grote stroom.

```text output
Switch# show etherchannel load-balance
EtherChannel Load-Balancing Configuration:
        src-dst-ip
```

Dit is een voorbeeld; de weergave verschilt per platform.

## Veelvoorkomende fouten

- Verwachten dat een bundel meer snelheid per stroom geeft.
- Een lid vervangen door een tragere poort waardoor de verdeling per hash niet meer past bij de capaciteit.
- Dezelfde hashmethode op beide kanten verwachten: de instelling is per switch en bepaalt alleen het uitgaande verkeer van die switch.

## Controle achteraf

```cisco safe
show etherchannel summary
show etherchannel load-balance
```

---
id: cisco-port-security-basis-configuratie
title: Cisco Port Security: basisconfiguratie op een access-poort
category: cisco
subcategory: Port Security
description: Stap-voor-stap Port Security instellen: maximum aantal MAC-adressen, statische of dynamische adressen, controle met show port-security en de voorwaarde dat de poort een vaste access-poort is.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: switchport port-security met maximum, mac-address en violation; opties verschillen per platform
difficulty: gemiddeld
tech: [Cisco IOS, Port Security]
tags: [cisco, port security, switchport port-security, maximum, mac-address, mac adres, access poort, beveiliging, show port-security, show port-security interface, secure-up, secure-shutdown, onbevoegde apparaten, rogue device, layer 2 beveiliging]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-port-security-sticky-aging, cisco-port-security-violation-modes, cisco-port-security-dhcp-snooping-dai, cisco-errdisable-herstel-recovery, cisco-access-poort-sjabloon]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Port Security beperkt welke apparaten op een poort mogen aansluiten, op basis van MAC-adres. Het is een beperkte maatregel (MAC-adressen zijn te vervalsen), maar het voorkomt toevallig inpluggen van extra switches of apparaten en beperkt MAC-flooding.

## Voorwaarden

- De poort moet een **statische access-poort** zijn (`switchport mode access`). Op een dynamische of trunkpoort wordt de opdracht geweigerd.
- Beslis vooraf hoeveel apparaten er horen (pc, pc plus telefoon, enzovoort).

## Stap 1: poort vastzetten en Port Security inschakelen

```cisco change
configure terminal
interface GigabitEthernet0/5
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 1
 switchport port-security violation shutdown
end
```

- `maximum 1` laat een MAC-adres toe; een tweede apparaat veroorzaakt een violation. Voor een telefoon met doorgelust pc heb je meestal `maximum 2` nodig.
- Zonder verdere opdrachten leert de switch het eerste adres dynamisch. Dat verdwijnt bij het herstarten van de switch.

## Stap 2 (optioneel): een vast MAC-adres toestaan

```cisco change
configure terminal
interface GigabitEthernet0/5
 switchport port-security mac-address 0011.2233.4455
end
```

Het adres is een voorbeeld. Gebruik `show mac address-table interface GigabitEthernet0/5` om het echte adres van het apparaat te zien.

## Voorbeelduitvoer

```text output
Switch# show port-security interface GigabitEthernet0/5
Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Shutdown
Aging Time                 : 0 mins
Aging Type                 : Absolute
SecureStatic Address Aging : Disabled
Maximum MAC Addresses      : 1
Total MAC Addresses        : 1
Configured MAC Addresses   : 1
Sticky MAC Addresses       : 0
Last Source Address:Vlan   : 0011.2233.4455:10
Security Violation Count   : 0
```

Dit is een voorbeeld; velden en volgorde kunnen per versie verschillen.

```cisco safe
show port-security
show port-security interface GigabitEthernet0/5
show port-security address
```

## Veelvoorkomende fouten

- Port Security op een poort zetten die nog `dynamic auto` is: de switch meldt dat de poort een dynamische poort is. Zet eerst `switchport mode access`.
- `maximum 1` op een poort met telefoon en pc: de poort valt in err-disabled zodra beide actief zijn.
- Een pc verplaatsen naar een andere poort of een netwerkkaart vervangen zonder het toegestane MAC-adres aan te passen.
- Er vanuit gaan dat Port Security tegen elke vorm van MAC-spoofing beschermt. Het is een aanvulling, geen volledige oplossing.

## Controle achteraf

```cisco safe
show port-security
show interfaces status
show mac address-table secure
```

---
id: cisco-port-security-sticky-aging
title: Cisco Port Security: sticky MAC-adressen en aging
category: cisco
subcategory: Port Security
description: Hoe sticky learning werkt, hoe je de geleerde adressen opslaat of wist en hoe aging tijd en type (absolute of inactivity) invloed hebben op wat de switch onthoudt.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: switchport port-security mac-address sticky, aging time en aging type
difficulty: gemiddeld
tech: [Cisco IOS, Port Security]
tags: [cisco, port security, sticky, mac-address sticky, aging, aging time, aging type, inactivity, absolute, clear port-security sticky, running-config, startup-config, geleerde adressen, kantoorwissel, verhuizing]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-port-security-basis-configuratie, cisco-port-security-violation-modes, cisco-configuratie-opslaan-back-uppen, cisco-errdisable-herstel-recovery]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij **sticky learning** leert de switch het MAC-adres van het eerste apparaat dynamisch en schrijft het als vast adres in de running-config. Zo hoef je adressen niet met de hand in te voeren, maar blijven ze wel behouden zolang je de configuratie opslaat.

## Sticky inschakelen

```cisco change
configure terminal
interface GigabitEthernet0/6
 switchport mode access
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
end
```

Na enige tijd verschijnt in de configuratie een regel als:

```text output
switchport port-security mac-address sticky 0011.2233.4455
```

Het adres is een voorbeeld.

> [!LET OP] Sticky-adressen staan in de running-config. Sla ze op met `copy running-config startup-config`, anders is de lijst na een herstart weg en leert de switch opnieuw.

```cisco change
copy running-config startup-config
```

## Sticky-adressen wissen

Een kantoorverhuizing of apparaatwissel vraagt dat je de oude adressen verwijdert:

```cisco change
clear port-security sticky interface GigabitEthernet0/6
```

Of alle dynamische adressen op een poort:

```cisco change
clear port-security dynamic interface GigabitEthernet0/6
```

> [!VERIFIEER] De precieze opties van `clear port-security` verschillen per platform en versie. Typ `clear port-security ?` om te zien wat jouw switch toestaat.

## Aging

Met aging laat je adressen na verloop van tijd verlopen, zodat een apparaat dat weggaat de plek weer vrijmaakt.

```cisco change
configure terminal
interface GigabitEthernet0/6
 switchport port-security aging time 10
 switchport port-security aging type inactivity
end
```

| Instelling | Betekenis |
|---|---|
| `aging time <min>` | Aantal minuten voor een adres verloopt (0 = uitgeschakeld) |
| `aging type absolute` | Adres verloopt na de ingestelde tijd, ongeacht activiteit |
| `aging type inactivity` | Adres verloopt pas als er die tijd geen verkeer van is |

> [!INFO] Voor adressen die je statisch hebt ingevoerd werkt aging pas als `switchport port-security aging static` is ingeschakeld. Sticky-adressen gedragen zich in dit opzicht afhankelijk van platform en versie; controleer dit met `show port-security interface`.

## Voorbeeld: kantoor met telefoon en pc

```cisco change
configure terminal
interface GigabitEthernet0/7
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 110
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
end
```

## Controle achteraf

```cisco safe
show port-security interface GigabitEthernet0/7
show port-security address
show running-config interface GigabitEthernet0/7
```

## Veelvoorkomende fouten

- Sticky inschakelen en vergeten op te slaan.
- Sticky-adressen na een apparaatvervanging laten staan; het nieuwe apparaat veroorzaakt dan een violation.
- Aging instellen zonder te begrijpen dat een adres dat verloopt tijdelijk plek geeft aan een ander apparaat.

---
id: cisco-port-security-violation-modes
title: Cisco Port Security: violation modes shutdown, restrict en protect
category: cisco
subcategory: Port Security
description: Vergelijking van de drie violation modes van Port Security: wat er gebeurt met verkeer, log en teller, wanneer de poort in err-disabled gaat en welke modus past bij welke omgeving.
kind: reference
platform: Cisco IOS en IOS XE (Catalyst-switches); extra modi per platform
version: switchport port-security violation shutdown|restrict|protect
difficulty: gemiddeld
tech: [Cisco IOS, Port Security]
tags: [cisco, port security, violation, shutdown, restrict, protect, err-disabled, security violation count, psecure-violation, sw_violation, %port_security-2-psecure_violation, logging, snmp trap, secure-shutdown, vergelijking]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-port-security-basis-configuratie, cisco-port-security-sticky-aging, cisco-errdisable-herstel-recovery, cisco-show-interfaces-status-lezen]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een violation ontstaat als een onbekend MAC-adres verkeer stuurt terwijl het maximum is bereikt, of als een adres dat op de ene poort is vastgelegd op een andere poort in hetzelfde VLAN opduikt. De violation mode bepaalt wat de switch dan doet.

## Vergelijking

| Modus | Verkeer van het overtredende adres | Poort | Log | Violation-teller |
|---|---|---|---|---|
| `shutdown` (standaard) | Poort stopt | Err-disabled | Ja | Ja |
| `restrict` | Wordt weggegooid; toegestane adressen blijven werken | Blijft up | Ja | Ja |
| `protect` | Wordt weggegooid; toegestane adressen blijven werken | Blijft up | Nee | Nee |

> [!INFO] `shutdown` is de standaard. Er bestaat op sommige platforms ook een variant die alleen het betrokken VLAN afsluit (`shutdown vlan`). Controleer met `switchport port-security violation ?` welke opties jouw switch heeft.

## Instellen

```cisco change
configure terminal
interface GigabitEthernet0/5
 switchport port-security violation restrict
end
```

## Wat zie je in het log?

```text output
%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address 0011.2233.4455 on port GigabitEthernet0/5.
%PM-4-ERR_DISABLE: psecure-violation error detected on Gi0/5, putting Gi0/5 in err-disable state
```

Dit zijn voorbeeldregels; de tekst kan per versie verschillen. De tweede regel verschijnt alleen bij `shutdown`.

## Welke modus kies je?

- **shutdown**: waar zekerheid belangrijker is dan beschikbaarheid, bijvoorbeeld in een serverruimte of op bedrijfskritische poorten. Je moet de poort daarna herstellen.
- **restrict**: op kantoorpoorten waar je een melding wilt, maar de gebruiker niet volledig wilt uitschakelen. Houd het log en de teller in de gaten.
- **protect**: zelden de beste keuze, omdat je niet merkt dat er een overtreding was.

## Herstel na shutdown

Zie ook het artikel over err-disable recovery.

```cisco change
configure terminal
interface GigabitEthernet0/5
 shutdown
 no shutdown
end
```

Of automatisch:

```cisco change
configure terminal
errdisable recovery cause psecure-violation
errdisable recovery interval 300
end
```

## Controle achteraf

```cisco safe
show port-security interface GigabitEthernet0/5
show interfaces status err-disabled
show logging | include PORT_SECURITY
```

## Veelvoorkomende fouten

- Poort herstellen zonder de oorzaak te verwijderen: de violation herhaalt zich direct.
- `protect` kiezen en dan niet begrijpen waarom een pc niet werkt zonder dat er iets in het log staat.
- Vergeten dat een telefoon met pc twee adressen nodig heeft.

---
id: cisco-errdisable-herstel-recovery
title: Cisco err-disable: oorzaak vinden en poorten herstellen
category: cisco
subcategory: Port Security
description: Wat err-disabled betekent, hoe je de oorzaak vindt met show interfaces status err-disabled en show errdisable recovery, handmatig herstelt en automatisch herstel per oorzaak instelt.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches); lijst met oorzaken per platform
version: errdisable recovery cause <oorzaak>, errdisable recovery interval, show errdisable detect
difficulty: gemiddeld
tech: [Cisco IOS, err-disable]
tags: [cisco, err-disabled, errdisable, errdisable recovery, errdisable recovery cause, errdisable recovery interval, show errdisable recovery, show errdisable detect, show interfaces status err-disabled, psecure-violation, bpduguard, link-flap, udld, storm-control, dhcp-rate-limit, arp-inspection, poort herstellen, shutdown no shutdown, %pm-4-err_disable]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-port-security-violation-modes, cisco-stp-portfast-bpduguard, cisco-udld-configuratie, cisco-storm-control, cisco-show-interfaces-status-lezen, cisco-l2-troubleshooting-diagnosepad]
rights: Privileged EXEC; configuratie vereist global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een switch zet een poort in `err-disabled` als een beveiligings- of stabiliteitsfunctie een overtreding vaststelt (BPDU Guard, Port Security, UDLD, storm control, link-flap en andere). De poort is dan functioneel uit. Dit artikel laat zien hoe je de oorzaak vindt en de poort veilig herstelt.

## Stap 1: welke poorten, welke oorzaak?

```cisco safe
show interfaces status err-disabled
show errdisable recovery
show errdisable detect
show logging | include ERR_DISABLE
```

```text output
Switch# show interfaces status err-disabled
Port      Name               Status       Reason               Err-disabled Vlans
Gi0/5     kantoor-12         err-disabled bpduguard
Gi0/9     printer-3          err-disabled psecure-violation
```

Dit is een voorbeeld; kolommen verschillen per versie. De kolom `Reason` benoemt de oorzaak.

## Stap 2: verhelp de oorzaak

| Reden | Mogelijke oorzaak |
|---|---|
| `bpduguard` | Switch of lus aan een access-poort |
| `psecure-violation` | Onbekend of te veel MAC-adressen |
| `udld` | Eenrichtingslink |
| `link-flap` | Flappende kabel of NIC |
| `storm-control` | Broadcast storm |
| `dhcp-rate-limit` | Te veel DHCP-berichten op een untrusted poort |
| `arp-inspection` | Te veel ARP-berichten (DAI-limiet) |

> [!VERIFIEER] Beschikbare oorzaken en hun namen verschillen per platform. Gebruik `errdisable recovery cause ?` om de lijst van jouw switch te zien.

## Stap 3: handmatig herstellen

```cisco change
configure terminal
interface GigabitEthernet0/5
 shutdown
 no shutdown
end
```

Ligt de oorzaak nog steeds vast, dan zet de switch de poort direct weer in err-disabled.

## Stap 4: automatisch herstel (optioneel)

```cisco change
configure terminal
errdisable recovery cause bpduguard
errdisable recovery cause psecure-violation
errdisable recovery interval 300
end
```

- Het interval is in seconden. De poort wordt na dat interval herstart; blijft de oorzaak bestaan, dan valt hij opnieuw uit.
- Gebruik automatisch herstel gericht, per oorzaak. Alles tegelijk herstellen (`all`) kan een lus maskeren.

> [!LET OP] Automatisch herstel van `bpduguard` op een poort waar een lus zit, veroorzaakt steeds opnieuw een korte storing. Los de oorzaak op in plaats van het interval te verkleinen.

## Controle achteraf

```cisco safe
show interfaces status
show errdisable recovery
```

## Veelvoorkomende fouten

- Alleen `no shutdown` doen zonder voorafgaand `shutdown`. Bij sommige versies is een expliciete shutdown nodig om de status te wissen.
- Err-disable recovery voor alle oorzaken aanzetten en dan niet meer weten waarom poorten steeds heen en weer gaan.
- Het log niet bekijken; de oorzaak staat er meestal in.


---
id: cisco-duplex-speed-mismatch
title: Cisco duplex- en speed-mismatch: herkennen en oplossen
category: cisco
subcategory: Poorten
description: Hoe een duplex- of speed-mismatch ontstaat, welke symptomen en tellers (CRC, late collisions, runts) ze geven, hoe je ze herkent met show interfaces en de CDP-melding, en hoe je ze oplost.
kind: troubleshooting
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: speed, duplex en auto-negotiation; gigabit-koper vereist auto-negotiation
difficulty: gemiddeld
tech: [Cisco IOS, Ethernet]
tags: [cisco, duplex mismatch, speed mismatch, auto-negotiation, half duplex, full duplex, late collisions, crc, runts, input errors, show interfaces, trage verbinding, duplex auto, speed auto, %cdp-4-duplex_mismatch, a-full, a-100]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-show-interfaces-foutteller, cisco-show-interfaces-status-lezen, cisco-l2-troubleshooting-diagnosepad, cisco-cdp-lldp]
rights: Privileged EXEC; wijzigen vereist global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptomen

- De verbinding is `up`, maar bestandsoverdracht is erg traag of haperig, vooral bij veel verkeer.
- Op een van de twee kanten lopen CRC-fouten en runts op; aan de andere kant late collisions.
- Pings werken, maar zware TCP-verbindingen zakken in.

## Hoe het ontstaat

Auto-negotiation laat beide kanten snelheid en duplex afstemmen. Wordt een kant handmatig vastgezet (bijvoorbeeld `speed 100` en `duplex full`) en staat de andere op auto, dan kan die laatste de **snelheid** wel afleiden, maar de **duplex** niet. Hij valt terug op half duplex. De ene kant verstuurt dan full duplex, de andere half: een duplex-mismatch.

## Stap 1: bekijk de poortstatus

```cisco safe
show interfaces status
show interfaces GigabitEthernet0/5
show interfaces GigabitEthernet0/5 counters errors
```

In `show interfaces status` betekent het voorvoegsel `a-` (bijvoorbeeld `a-full`, `a-100`) dat de waarde automatisch is onderhandeld. Een waarde zonder voorvoegsel is handmatig ingesteld.

```text output
Port      Name       Status       Vlan    Duplex  Speed Type
Gi0/5     kantoor-4  connected    10      a-full  a-100 10/100/1000BaseTX
```

Dit is een voorbeeld.

## Stap 2: zoek de foutentellers

In `show interfaces GigabitEthernet0/5`:

| Teller | Wijst op |
|---|---|
| `late collision` | Duplex-mismatch, ook te lange kabel of defect |
| `CRC` en `input errors` | Fouten door mismatch of slechte kabel |
| `runts` | Te korte frames, vaak mismatch of collisions |
| `output errors` | Problemen aan de zendkant |

Een teller die snel oploopt is relevanter dan een oud totaal. Zet tellers op nul en kijk opnieuw:

```cisco change
clear counters GigabitEthernet0/5
```

## Stap 3: CDP-melding

CDP kan een mismatch melden (alleen als beide kanten Cisco zijn en CDP aanstaat):

```text output
%CDP-4-DUPLEX_MISMATCH: duplex mismatch discovered on GigabitEthernet0/5 (not half duplex), with Switch2 GigabitEthernet0/2 (half duplex).
```

Dit is een voorbeeld; de exacte tekst kan per versie verschillen.

## Stap 4: oplossen

Voorkeur: laat beide kanten op auto staan.

```cisco change
configure terminal
interface GigabitEthernet0/5
 speed auto
 duplex auto
end
```

Moet een kant vast (bijvoorbeeld oud apparaat dat geen negotiation doet), zet dan beide kanten expliciet op dezelfde waarde:

```cisco change
configure terminal
interface GigabitEthernet0/5
 speed 100
 duplex full
end
```

> [!LET OP] Bij 1000BASE-T (gigabit over koper) hoort auto-negotiation altijd aan te staan. Een vaste snelheid op een gigabit-koperlink kan onverwacht gedrag geven; controleer in de documentatie wat jouw platform toestaat.

## Veelvoorkomende fouten

- Een kant vastzetten en de andere op auto laten staan.
- Een slechte kabel (te lang, beschadigd, Cat5 bij gigabit) aanzien voor een mismatch.
- Telkens `clear counters` doen zonder de oorzaak te zoeken.
- Het probleem alleen op de switch bekijken terwijl de NIC-instelling van de pc fout staat.

## Controle achteraf

```cisco safe
show interfaces GigabitEthernet0/5 | include duplex|errors|CRC|collision
show interfaces status
```

---
id: cisco-rspan-configuratie
title: Cisco RSPAN: verkeer spiegelen naar een andere switch
category: cisco
subcategory: Monitoring
description: Uitleg en voorbeeldconfiguratie van Remote SPAN (RSPAN): een speciaal VLAN, source-sessie op de ene switch en destination-sessie op de andere, met de beperkingen en controles.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches); RSPAN niet op alle platforms of licenties
version: monitor session met remote vlan; remote-span in VLAN-configuratie
difficulty: gevorderd
tech: [Cisco IOS, SPAN, RSPAN]
tags: [cisco, rspan, remote span, span, monitor session, source remote vlan, destination remote vlan, remote-span, port mirroring, poortspiegeling, packet capture, wireshark, ids, show monitor session, trunk]
wp: [B1-K2-W2, P2-K2-W2]
related: [cisco-local-span-packetcapture, cisco-cdp-lldp, cisco-trunk-allowed-vlan-beheren, cisco-l2-troubleshooting-diagnosepad]
rights: Privileged EXEC en global configuration op beide switches
status: unverified
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met lokale SPAN spiegel je verkeer van de ene poort naar een andere poort op dezelfde switch. **RSPAN** doet dat over meerdere switches heen: de gespiegelde frames reizen in een speciaal RSPAN-VLAN over trunks naar de switch waar de analyse-pc (of IDS) hangt.

> [!VERIFIEER] RSPAN-ondersteuning, beperkingen (bijvoorbeeld aantal sessies) en syntaxis verschillen per platform en versie. Controleer in de documentatie van jouw switch.

## Voorbeeldopzet

- Switch A (`SW-A`): bron-poort `Gi0/5` waar de server aan hangt.
- Switch B (`SW-B`): bestemmingspoort `Gi0/24` met de analyse-pc.
- De twee switches zijn verbonden via een trunk.
- RSPAN-VLAN 900.

## Stap 1: RSPAN-VLAN op beide switches (en eventuele tussenswitches)

```cisco change
configure terminal
vlan 900
 name RSPAN
 remote-span
exit
end
```

Het VLAN moet op elke trunk tussen bron en bestemming zijn toegestaan.

## Stap 2: bronsessie op SW-A

```cisco change
configure terminal
monitor session 1 source interface GigabitEthernet0/5 both
monitor session 1 destination remote vlan 900
end
```

## Stap 3: bestemmingssessie op SW-B

```cisco change
configure terminal
monitor session 1 source remote vlan 900
monitor session 1 destination interface GigabitEthernet0/24
end
```

## Controleren

```cisco safe
show monitor session 1
show vlan remote-span
show interfaces trunk
```

```text output
SW-B# show monitor session 1
Session 1
---------
Type                   : Remote Destination Session
Source RSPAN VLAN      : 900
Destination Ports      : Gi0/24
```

Dit is een voorbeeld; weergave en velden verschillen per versie.

## Aandachtspunten

- De bestemmingspoort stuurt geen normaal verkeer meer; sluit er alleen het analyse-apparaat op aan.
- Gespiegeld verkeer kan de trunk flink belasten. Meet de belasting.
- Er is een limiet op het aantal sessies; check met `show monitor`.
- Gespiegeld verkeer bevat mogelijk vertrouwelijke gegevens. Behandel opnames als gevoelig.

## Opruimen

```cisco change
configure terminal
no monitor session 1
end
```

## Veelvoorkomende fouten

- Het RSPAN-VLAN niet op alle trunks tussen de switches toegestaan.
- `remote-span` vergeten op het VLAN.
- Een bestemmingspoort gebruiken die ook productieverkeer draagt.
- Vergeten de sessie na afloop te verwijderen.

## Controle achteraf

```cisco safe
show monitor
show running-config | include monitor
```

---
id: cisco-native-vlan-mismatch-troubleshooting
title: Cisco native VLAN mismatch: herkennen en oplossen
category: cisco
subcategory: VLAN
description: Symptomen en oplossing van een native VLAN-mismatch op een 802.1Q-trunk: CDP- en STP-meldingen, verkeer dat in het verkeerde VLAN terechtkomt en hoe je beide kanten gelijk zet.
kind: troubleshooting
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: switchport trunk native vlan; meldingstekst per versie
difficulty: gemiddeld
tech: [Cisco IOS, 802.1Q]
tags: [cisco, native vlan, native vlan mismatch, 802.1q, trunk, untagged, %cdp-4-native_vlan_mismatch, vlan hopping, vlan 1, switchport trunk native vlan, show interfaces trunk, stp inconsistent, pvid]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-trunk-8021q-native-vlan, cisco-show-vlan-trunk-status, cisco-trunk-allowed-vlan-beheren, cisco-l2-troubleshooting-diagnosepad]
rights: Privileged EXEC; herstel vereist global configuration
status: practice
errorcodes: []
source: IEEE 802.1Q (VLAN-tagging) | https://www.ieee802.org/1/ | general | niet live gecontroleerd (2026-12)
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptomen

- Logmeldingen over een native VLAN-mismatch.
- Verkeer van het ene VLAN verschijnt in het andere (lekken).
- STP meldt inconsistenties of blokkeert een poort in een specifiek VLAN.

## Wat is de native VLAN?

Op een 802.1Q-trunk gaan frames van de **native VLAN** zonder tag over de link. Als beide kanten een andere native VLAN hebben, interpreteert de ontvanger ongetagde frames in een ander VLAN dan de zender bedoelde. Verkeer lekt dus tussen VLAN's.

## Stap 1: herken de melding

```text output
%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on GigabitEthernet0/24 (1), with Switch2 GigabitEthernet0/24 (99).
```

Dit is een voorbeeld; de exacte tekst kan per versie verschillen. Het eerste getal is het lokale native VLAN, het tweede dat van de buur. STP-berichten zoals een PVID-inconsistentie kunnen ook verschijnen.

## Stap 2: vergelijk beide kanten

```cisco safe
show interfaces trunk
show interfaces GigabitEthernet0/24 switchport
show cdp neighbors detail
```

De kolom `Native vlan` in `show interfaces trunk` en het veld `Trunking Native Mode VLAN` in `show interfaces ... switchport` moeten op beide switches gelijk zijn.

## Stap 3: kies en zet gelijk

Gebruik bij voorkeur een ongebruikt VLAN als native VLAN (bijvoorbeeld 999), zonder gebruikers, en zet dat op alle trunks identiek:

```cisco change
configure terminal
vlan 999
 name NATIVE-ONGEBRUIKT
exit
interface GigabitEthernet0/24
 switchport trunk native vlan 999
end
```

> [!WAARSCHUWING] Wijzig de native VLAN op beide kanten. Doe je dat op een kant, dan ontstaat tijdelijk juist een mismatch. Gebruik console- of out-of-band-toegang.

Verkeer dat nu ongetagd over de trunk ging, hoort in het oude native VLAN. Controleer of er apparaten ongetagd op de trunk zitten (bijvoorbeeld een access point of server) en pas die aan.

## Veelvoorkomende fouten

- Native VLAN op een kant aanpassen, andere kant vergeten.
- Native VLAN 1 laten staan op alle trunks.
- Het mismatch-bericht negeren omdat de verbinding `up` is.
- Een trunk naar een apparaat van een andere fabrikant gebruiken zonder af te stemmen wat dat apparaat als native VLAN beschouwt.

## Controle achteraf

```cisco safe
show interfaces trunk
show logging | include NATIVE
```

---
id: cisco-trunk-allowed-vlan-beheren
title: Cisco trunk: toegestane VLAN's beheren met allowed vlan add en remove
category: cisco
subcategory: VLAN
description: Hoe je de lijst met toegestane VLAN's op een trunk aanpast zonder per ongeluk alles te overschrijven (add, remove, except, all, none), met voorbeelden en de gevolgen voor pruning.
kind: command
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: switchport trunk allowed vlan met add, remove, except, all en none
difficulty: gemiddeld
tech: [Cisco IOS, 802.1Q]
tags: [cisco, trunk, allowed vlan, switchport trunk allowed vlan, add, remove, except, none, all, vlan pruning, vlan lijst, trunk beperken, verkeerde vlan lijst, overschrijven, show interfaces trunk]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-trunk-8021q-native-vlan, cisco-show-vlan-trunk-status, cisco-native-vlan-mismatch-troubleshooting, cisco-trunk-uplink-sjabloon]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een trunk laat standaard alle VLAN's door. Uit veiligheid en overzicht beperk je dat tot de VLAN's die echt nodig zijn. De syntaxis heeft een bekende valkuil: de opdracht zonder `add` **vervangt** de hele lijst.

## Syntaxis

| Opdracht | Effect |
|---|---|
| `switchport trunk allowed vlan 10,20,99` | Vervangt de lijst door precies deze VLAN's |
| `switchport trunk allowed vlan add 30` | Voegt VLAN 30 toe aan de bestaande lijst |
| `switchport trunk allowed vlan remove 20` | Haalt VLAN 20 uit de lijst |
| `switchport trunk allowed vlan except 50` | Alle VLAN's behalve 50 |
| `switchport trunk allowed vlan all` | Alle VLAN's (standaard) |
| `switchport trunk allowed vlan none` | Geen VLAN's |

## Voorbeeld: lijst veilig uitbreiden

```cisco change
configure terminal
interface GigabitEthernet0/24
 switchport trunk allowed vlan add 30
end
```

> [!GEVAAR] Typ je `switchport trunk allowed vlan 30` zonder `add`, dan vervang je de hele lijst en laat de trunk alleen VLAN 30 door. Alle andere VLAN's vallen weg, mogelijk inclusief het beheer-VLAN. Gebruik altijd `add` of `remove` bij een bestaande trunk en gebruik console-toegang bij uplinks.

## Voorbeeld: lijst bij nieuwe trunk

```cisco change
configure terminal
interface GigabitEthernet0/24
 switchport mode trunk
 switchport trunk allowed vlan 10,20,99
 switchport trunk native vlan 999
end
```

## Controleren

```cisco safe
show interfaces GigabitEthernet0/24 trunk
show running-config interface GigabitEthernet0/24
```

```text output
Port        Vlans allowed on trunk
Gi0/24      10,20,99

Port        Vlans allowed and active in management domain
Gi0/24      10,20,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi0/24      10,20,99
```

Dit is een voorbeeld. De drie blokken tonen achtereenvolgens: toegestaan, toegestaan en bestaand, en forwarding in spanning tree.

## Een VLAN verschijnt niet in het derde blok

Een VLAN dat toegestaan is maar niet in het derde blok staat, is niet in forwarding of bestaat niet op deze switch (controleer `show vlan brief`) of wordt door STP geblokkeerd (`show spanning-tree vlan <n>`).

## Veelvoorkomende fouten

- `allowed vlan` zonder `add` gebruiken en de lijst overschrijven.
- VLAN wel toegestaan op de ene, niet op de andere trunk-kant.
- VLAN's toestaan die niet bestaan in de VLAN-database; ze verschijnen niet bij `allowed and active`.
- Het beheer-VLAN of het native VLAN per ongeluk uit de lijst halen.

## Controle achteraf

```cisco safe
show interfaces trunk
show vlan brief
```

---
id: cisco-vlan-verwijderen-inactieve-poorten
title: Cisco VLAN verwijderen: gevolgen voor poorten en veilige werkwijze
category: cisco
subcategory: VLAN
description: Wat er gebeurt met poorten als je een VLAN verwijdert (inactive), hoe je ze eerst verplaatst, hoe je het VLAN opruimt in trunks en SVI's en hoe je een verwijderd VLAN herstelt.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: no vlan <id>; gedrag van VLAN-database afhankelijk van VTP-modus
difficulty: gemiddeld
tech: [Cisco IOS, VLAN]
tags: [cisco, vlan verwijderen, no vlan, inactive, poort inactive, vlan opruimen, vlan database, show vlan brief, svi verwijderen, allowed vlan, vlan herstellen, vtp, poort zonder vlan]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-vlan-aanmaken-toewijzen, cisco-vtp-revision-risico-herstel, cisco-trunk-allowed-vlan-beheren, cisco-show-interfaces-status-lezen]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VLAN verwijderen lijkt eenvoudig, maar poorten die nog aan dat VLAN zijn toegewezen blijven aan het VLAN-nummer gekoppeld en worden **inactive**. Gebruikers verliezen dan hun verbinding. Verplaats dus eerst de poorten.

## Stap 1: inventariseer

```cisco safe
show vlan brief
show interfaces status
show running-config | include switchport access vlan 30
show running-config | section interface Vlan30
show running-config | include allowed vlan
```

Noteer welke poorten, SVI's, DHCP-scopes en trunklijsten naar het VLAN verwijzen.

## Stap 2: verplaats poorten en ruim verwijzingen op

```cisco change
configure terminal
interface range GigabitEthernet0/10 - 12
 switchport access vlan 10
exit
no interface vlan 30
interface GigabitEthernet0/24
 switchport trunk allowed vlan remove 30
end
```

## Stap 3: verwijder het VLAN

```cisco change
configure terminal
no vlan 30
end
```

> [!LET OP] In VTP-server- of clientmodus wordt de verwijdering via VTP naar andere switches doorgegeven. Controleer eerst `show vtp status`, zeker in een netwerk waar VTP actief is.

## Wat je ziet bij inactieve poorten

```text output
Port      Name       Status       Vlan    Duplex  Speed Type
Gi0/10    kantoor-9  inactive     30      auto    auto  10/100/1000BaseTX
```

Dit is een voorbeeld. De status `inactive` met een VLAN-nummer dat niet meer bestaat is de typische aanwijzing.

## Herstellen

Maak het VLAN opnieuw aan. Poorten met dat VLAN-nummer worden dan weer actief zonder dat je ze hoeft aan te passen:

```cisco change
configure terminal
vlan 30
 name BOEKHOUDING
end
```

## Veelvoorkomende fouten

- `no vlan` uitvoeren zonder poorten te verplaatsen.
- Een SVI laten staan voor een VLAN dat niet meer bestaat.
- VLAN verwijderen op een switch in een VTP-domein zonder de gevolgen elders te kennen.
- VLAN 1 of de standaardreeks 1002-1005 proberen te verwijderen: dat kan niet.

## Controle achteraf

```cisco safe
show vlan brief
show interfaces status
show vtp status
```

---
id: cisco-show-interfaces-status-lezen
title: Cisco show interfaces status lezen: connected, notconnect, err-disabled en inactive
category: cisco
subcategory: Poorten
description: Uitleg van de kolommen en statussen in show interfaces status: connected, notconnect, disabled, err-disabled, inactive, monitoring, de betekenis van a-full en a-1000 en wat je er per status mee doet.
kind: reference
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: show interfaces status; kolommen en statuswaarden per platform
difficulty: beginner
tech: [Cisco IOS, Ethernet]
tags: [cisco, show interfaces status, connected, notconnect, disabled, err-disabled, inactive, monitoring, suspended, a-full, a-1000, duplex, speed, type, poortstatus, vlan kolom, trunk, routed, poort lezen]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-show-commando-overzicht-switch, cisco-errdisable-herstel-recovery, cisco-duplex-speed-mismatch, cisco-vlan-verwijderen-inactieve-poorten, cisco-l2-troubleshooting-diagnosepad]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

`show interfaces status` is het snelste overzicht van alle poorten. Dit artikel legt uit wat elke status betekent en wat je erna doet.

## Voorbeelduitvoer

```text output
Switch# show interfaces status

Port      Name               Status       Vlan       Duplex  Speed Type
Gi0/1     pc-kantoor-1       connected    10         a-full  a-1000 10/100/1000BaseTX
Gi0/2     printer-2          connected    10         a-full  a-100 10/100/1000BaseTX
Gi0/3                        notconnect   10           auto   auto 10/100/1000BaseTX
Gi0/4     oud-poort          disabled     1            auto   auto 10/100/1000BaseTX
Gi0/5     kantoor-5          err-disabled 10           auto   auto 10/100/1000BaseTX
Gi0/6     kantoor-6          inactive     30           auto   auto 10/100/1000BaseTX
Gi0/24    uplink-ds1         connected    trunk      a-full  a-1000 10/100/1000BaseTX
```

Dit is een voorbeeld.

## Statussen

| Status | Betekenis | Wat te doen |
|---|---|---|
| `connected` | Link is up en de poort werkt | Niets |
| `notconnect` | Geen link: niets aangesloten, kabel los of defect, apparaat uit | Kabel, apparaat, patchpaneel controleren |
| `disabled` | Poort staat administratief uit (`shutdown`) | `no shutdown` als dit niet de bedoeling is |
| `err-disabled` | De switch heeft de poort uitgezet door een beveiligingsfunctie | Oorzaak zoeken, zie het err-disable-artikel |
| `inactive` | VLAN bestaat niet of is niet actief | VLAN aanmaken of poort verplaatsen |
| `monitoring` | Poort is SPAN-bestemming | Normaal tijdens een opname |
| `suspended` | Poort is uit bundel gehaald (EtherChannel) of door een vergelijkbare reden | EtherChannel controleren |

> [!VERIFIEER] Niet alle waarden komen voor op elk platform. Gebruik `show interfaces <poort>` voor de volledige statusregel.

## Kolommen

- `Vlan`: het access-VLAN, of `trunk` voor een trunk, of `routed` voor een gerouteerde poort.
- `Duplex` en `Speed`: een voorvoegsel `a-` betekent automatisch onderhandeld (`a-full`, `a-1000`). Zonder voorvoegsel is de waarde handmatig ingesteld.
- `Type`: het poort- of SFP-type.

## Handige varianten

```cisco safe
show interfaces status err-disabled
show interfaces status | exclude notconnect
show interfaces GigabitEthernet0/5
show interfaces GigabitEthernet0/5 | include line protocol
```

De regel `line protocol` kan er zo uitzien:

```text output
GigabitEthernet0/5 is down, line protocol is down (err-disabled)
```

## Veelvoorkomende fouten

- `notconnect` aanzien voor een configuratiefout; vaak is het fysiek.
- `inactive` aanzien voor een kabelprobleem; het VLAN ontbreekt dan juist.
- `disabled` laten staan terwijl een gebruiker die poort nodig heeft.

## Controle achteraf

```cisco safe
show interfaces status
show vlan brief
```

---
id: cisco-mac-flapping-diagnose
title: Cisco MAC flapping: een MAC-adres dat tussen poorten wisselt
category: cisco
subcategory: Troubleshooting
description: Wat een melding over MAC flapping betekent, de gangbare oorzaken (lus, dubbele verbinding, virtualisatie, NIC-teaming) en hoe je met show mac address-table de bron vindt en oplost.
kind: troubleshooting
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: Meldingstekst %SW_MATM-4-MACFLAP_NOTIF kan per versie verschillen
difficulty: gevorderd
tech: [Cisco IOS, MAC-adrestabel]
tags: [cisco, mac flapping, macflap, %sw_matm-4-macflap_notif, mac address-table, flapping, lus, loop, nic teaming, vmware, hyper-v, dubbele verbinding, stp, show mac address-table address, rogue switch, mac verhuist]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-mac-adrestabel, cisco-stp-troubleshooting-topology-changes, cisco-l2-troubleshooting-diagnosepad, cisco-etherchannel-troubleshooting-mismatch]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptoom

Het log meldt dat een MAC-adres steeds op een andere poort wordt geleerd:

```text output
%SW_MATM-4-MACFLAP_NOTIF: Host 0011.2233.4455 in vlan 10 is flapping between port Gi0/1 and port Gi0/2
```

Dit is een voorbeeld; de tekst kan per versie verschillen. Gevolg: onregelmatig pakketverlies, trage verbindingen en mogelijk hoge CPU.

## Mogelijke oorzaken

| Oorzaak | Toelichting |
|---|---|
| Layer 2-lus | Frames komen via twee wegen terug; STP ontbreekt, is gefilterd of faalt |
| Dubbele verbinding | Een host of switch hangt via twee poorten aan hetzelfde VLAN zonder bundel |
| NIC-teaming of virtualisatie | Server of hypervisor gebruikt een MAC op twee fysieke links zonder LACP |
| Onbeheerde switch | Een kleine switch met een lus erachter |
| EtherChannel-fout | Bundel is niet gevormd en beide links werken als losse poorten |
| MAC-spoofing | Een ander apparaat gebruikt hetzelfde MAC |

## Stap 1: wat is het adres en waar zit het?

```cisco safe
show mac address-table address 0011.2233.4455
show mac address-table interface GigabitEthernet0/1
show mac address-table interface GigabitEthernet0/2
```

Welke van de twee poorten is de legitieme? Volg de kabel of gebruik `show cdp neighbors` en `show lldp neighbors` op elke poort.

## Stap 2: controleer STP en lussen

```cisco safe
show spanning-tree vlan 10
show spanning-tree summary
show interfaces GigabitEthernet0/1 counters
```

Staat een poort niet in blocking terwijl er twee wegen zijn? Staat BPDU-filtering aan op een poort (niet standaard)? Zie ook het STP-troubleshootingartikel.

## Stap 3: controleer teaming en bundels

Is het adres van een server of hypervisor, controleer dan hoe de NIC's zijn geconfigureerd. Voor actieve verdeling over twee poorten is een EtherChannel met LACP nodig; of kies een teamingmodus die niet tegelijk dezelfde MAC op twee poorten gebruikt.

```cisco safe
show etherchannel summary
```

## Stap 4: herstel

- Verwijder of corrigeer de ongewenste verbinding.
- Zet PortFast en BPDU Guard op access-poorten om lussen te voorkomen.
- Stel teaming of LACP af tussen server en switch.

## Veelvoorkomende fouten

- Aannemen dat de melding een defecte switch aantoont. Het is bijna altijd een lus of een configuratiefout daarbuiten.
- Alleen de MAC-tabel legen met `clear mac address-table dynamic` en dan geen verdere diagnose doen.
- Een tijdelijke flapping bij failover van een cluster of virtuele machine aanzien voor een lus; kijk of het blijft optreden.

## Controle achteraf

```cisco safe
show logging | include MACFLAP
show mac address-table address 0011.2233.4455
```

---
id: cisco-poort-resetten-default-interface
title: Cisco poort resetten: shutdown, no shutdown en default interface
category: cisco
subcategory: Poorten
description: Hoe je een switchpoort herstart of volledig terugzet naar de fabrieksinstellingen met shutdown/no shutdown en default interface, met een veilige werkwijze en wat er daarna nog moet.
kind: command
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: default interface <poort>; het gedrag van enkele standaardwaarden kan per platform verschillen
difficulty: beginner
tech: [Cisco IOS, interface]
tags: [cisco, poort resetten, default interface, shutdown, no shutdown, interface range, poort herstarten, link bounce, standaardinstellingen, configuratie wissen poort, description, switchport]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-errdisable-herstel-recovery, cisco-access-poort-sjabloon, cisco-cli-modi-navigatie]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms wil je een poort herstarten (bijvoorbeeld na een err-disable of om de link te laten onderhandelen), en soms wil je hem helemaal terugzetten naar de standaard voordat je hem opnieuw configureert.

## Poort herstarten

```cisco change
configure terminal
interface GigabitEthernet0/5
 shutdown
 no shutdown
end
```

De link gaat kort omlaag en daarna weer omhoog. Aangesloten apparaten verliezen kort de verbinding.

## Meerdere poorten tegelijk

```cisco change
configure terminal
interface range GigabitEthernet0/1 - 4
 shutdown
 no shutdown
end
```

## Poort terugzetten naar standaard

```cisco change
configure terminal
default interface GigabitEthernet0/5
end
```

Daarmee verdwijnen alle ingestelde opdrachten van die poort (VLAN, description, port-security, STP-opties). De poort staat daarna in de standaardinstelling van jouw platform.

> [!LET OP] De standaardinstelling kan een poort in `dynamic auto` zetten en admin up. Maak de poort direct goed: stel een access-modus in of zet hem uit. Laat een niet-gebruikte poort niet op de standaard staan.

## Een niet-gebruikte poort beveiligen

```cisco change
configure terminal
interface GigabitEthernet0/5
 description NIET-GEBRUIKT
 switchport mode access
 switchport access vlan 999
 shutdown
end
```

## Controle achteraf

```cisco safe
show running-config interface GigabitEthernet0/5
show interfaces status
show interfaces GigabitEthernet0/5
```

## Veelvoorkomende fouten

- `default interface` uitvoeren op een uplink zonder console-toegang.
- Na `default interface` vergeten het VLAN, de modus en de beveiligingsopties opnieuw in te stellen.
- Een poort laten staan als `notconnect` in een VLAN met gebruikers in plaats van hem uit te zetten.

---
id: cisco-access-poort-sjabloon
title: Cisco access-poort sjabloon voor eindgebruikers
category: cisco
subcategory: Sjablonen
description: Een volledig voorbeeld van een access-poortconfiguratie voor een werkplek: VLAN, voice VLAN, PortFast, BPDU Guard, Port Security en storm control, met uitleg per regel en controle.
kind: template
platform: Cisco IOS en IOS XE (Catalyst-switches); sommige opdrachten per platform controleren
version: Combinatie van access-opdrachten; niet elk platform ondersteunt elke optie
difficulty: gemiddeld
tech: [Cisco IOS, Layer 2]
tags: [cisco, sjabloon, template, access poort, werkplek, eindgebruiker, portfast, bpduguard, port security, storm control, voice vlan, switchport nonegotiate, standaard configuratie, golden config]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-stp-portfast-bpduguard, cisco-port-security-basis-configuratie, cisco-storm-control, cisco-voice-vlan, cisco-poort-resetten-default-interface, cisco-trunk-uplink-sjabloon]
rights: Global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaardsjabloon voor een werkplekpoort met pc en IP-telefoon. Pas VLAN-nummers, limieten en maxima aan op jouw netwerk.

## Het sjabloon

```cisco change
configure terminal
interface range GigabitEthernet0/1 - 20
 description WERKPLEK
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 110
 switchport nonegotiate
 spanning-tree portfast
 spanning-tree bpduguard enable
 switchport port-security
 switchport port-security maximum 2
 switchport port-security violation restrict
 switchport port-security mac-address sticky
 storm-control broadcast level 20
 storm-control multicast level 30
 no shutdown
end
copy running-config startup-config
```

## Toelichting per regel

| Regel | Waarom |
|---|---|
| `switchport mode access` | Poort wordt nooit een trunk (voorkomt DTP-onderhandeling) |
| `switchport access vlan 10` | Data-VLAN van de gebruiker |
| `switchport voice vlan 110` | Apart VLAN voor de IP-telefoon |
| `switchport nonegotiate` | Geen DTP-berichten op de poort |
| `spanning-tree portfast` | Poort gaat direct naar forwarding |
| `spanning-tree bpduguard enable` | Poort valt uit bij een BPDU |
| `port-security maximum 2` | Telefoon en pc |
| `violation restrict` | Melding en drop zonder de poort uit te zetten |
| `mac-address sticky` | Adressen automatisch vastleggen |
| `storm-control` | Beperkt een storm op de poort |

> [!VERIFIEER] `switchport nonegotiate` en sommige storm-control- en port-securityopties zijn platformafhankelijk. Test het sjabloon eerst op een poort voor je een bereik instelt.

## Variaties

- Poorten naar access points of printers: gebruik `maximum 1` en geen voice VLAN.
- Beveiligde ruimtes: kies `violation shutdown` en zet err-disable recovery uit.
- Poorten naar servers met meerdere NIC's: geen Port Security of een hoger maximum.

## Voorbeelduitvoer ter controle

```text output
Switch# show port-security interface GigabitEthernet0/5
Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Restrict
Maximum MAC Addresses      : 2
```

Dit is een voorbeeld.

## Controle achteraf

```cisco safe
show running-config interface GigabitEthernet0/5
show interfaces status
show port-security interface GigabitEthernet0/5
show spanning-tree interface GigabitEthernet0/5 portfast
```

## Veelvoorkomende fouten

- Een sjabloon op een uplink toepassen: PortFast, BPDU Guard en Port Security horen daar niet.
- Port Security maximum 1 op een poort met telefoon.
- Het voice VLAN niet aanmaken of niet toestaan op de uplink.

---
id: cisco-trunk-uplink-sjabloon
title: Cisco trunk-uplink sjabloon tussen switches
category: cisco
subcategory: Sjablonen
description: Een volledig voorbeeld van een trunk-uplink tussen twee switches: expliciete trunkmodus, DTP uit, toegestane VLAN's, native VLAN, beschrijving, UDLD en Root Guard waar passend, met controle.
kind: template
platform: Cisco IOS en IOS XE (Catalyst-switches); sommige opdrachten per platform controleren
version: Standaard trunkopdrachten; encapsulation dot1q is op sommige platforms de enige optie
difficulty: gemiddeld
tech: [Cisco IOS, 802.1Q]
tags: [cisco, sjabloon, template, trunk, uplink, switch naar switch, dot1q, allowed vlan, native vlan, nonegotiate, description, udld, root guard, etherchannel, standaard configuratie]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-trunk-8021q-native-vlan, cisco-dtp-uitschakelen, cisco-trunk-allowed-vlan-beheren, cisco-native-vlan-mismatch-troubleshooting, cisco-access-poort-sjabloon, cisco-svi-switch-beheerinterface]
rights: Global configuration; console- of out-of-band-toegang aanbevolen
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een vaste opzet voor een uplink tussen twee switches zodat de trunk voorspelbaar is, niet onderhandelt en alleen de nodige VLAN's draagt.

## Het sjabloon

```cisco change
configure terminal
interface GigabitEthernet0/24
 description UPLINK naar DS1 Gi1/0/1
 switchport mode trunk
 switchport nonegotiate
 switchport trunk allowed vlan 10,20,99,110
 switchport trunk native vlan 999
 no shutdown
end
copy running-config startup-config
```

> [!VERIFIEER] Op sommige platforms moet je eerst `switchport trunk encapsulation dot1q` geven voordat `switchport mode trunk` wordt geaccepteerd; op andere bestaat die opdracht niet omdat alleen 802.1Q wordt ondersteund. Typ `switchport trunk encapsulation ?`.

## Toelichting per regel

| Regel | Waarom |
|---|---|
| `description` | Beschrijft de andere kant; handig bij troubleshooting |
| `switchport mode trunk` | Vaste trunk, geen onderhandeling |
| `switchport nonegotiate` | Geen DTP-berichten |
| `allowed vlan 10,20,99,110` | Alleen nodige VLAN's, inclusief beheer en voice |
| `native vlan 999` | Ongebruikt VLAN als native, gelijk aan beide kanten |
| `no shutdown` | Poort aan |

## Bijbehorende maatregelen

- Maak VLAN 999 aan zonder gebruikers en geen SVI.
- Op de tegenovergestelde kant van de link exact dezelfde native VLAN en lijst.
- Op downlinks vanaf de distributielaag kun je Root Guard inschakelen (`spanning-tree guard root`).
- Voor glasvezel overweeg je UDLD op beide kanten.
- Meerdere uplinks: bundel ze in een EtherChannel en zet de trunkinstellingen op de port-channel.

## Controleren

```cisco safe
show interfaces GigabitEthernet0/24 trunk
show interfaces GigabitEthernet0/24 switchport
show spanning-tree interface GigabitEthernet0/24
show cdp neighbors GigabitEthernet0/24
```

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/24      on           802.1q         trunking      999
```

Dit is een voorbeeld.

## Veelvoorkomende fouten

- Native VLAN aan een kant anders.
- `allowed vlan` zonder `add` op een bestaande trunk.
- Beheer-VLAN of voice VLAN vergeten in de lijst.
- `nonegotiate` aan een kant terwijl de andere kant nog `dynamic desirable` is.

---
id: cisco-dhcp-snooping-configureren
title: Cisco DHCP Snooping: configureren, trusted poorten en binding-tabel
category: cisco
subcategory: Layer 2 beveiliging
description: DHCP Snooping stap voor stap instellen: VLAN's activeren, uplinks en DHCP-servers als trusted markeren, rate-limiting, de binding-tabel lezen en Option 82 als bekende valkuil.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: ip dhcp snooping, vlan, trust, limit rate, information option; standaardgedrag per versie
difficulty: gemiddeld
tech: [Cisco IOS, DHCP Snooping]
tags: [cisco, dhcp snooping, ip dhcp snooping, trust, untrusted, rogue dhcp, binding table, show ip dhcp snooping binding, limit rate, option 82, information option, database, dhcp spoofing, layer 2 beveiliging, snooping database, dai voorwaarde]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-port-security-dhcp-snooping-dai, cisco-dai-configureren, cisco-ip-source-guard, cisco-dhcp-server-relay-ip-helper, cisco-errdisable-herstel-recovery]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

DHCP Snooping filtert DHCP-verkeer. Alleen poorten die je als **trusted** markeert mogen DHCP-serverberichten (Offer, Ack) sturen. Zo kan een rogue DHCP-server in het kantoor geen verkeerd adres of gateway uitdelen. Daarnaast bouwt de switch een **binding-tabel** (MAC, IP, VLAN, poort) die Dynamic ARP Inspection en IP Source Guard gebruiken.

## Voorbeeldopzet

- VLAN 10 en 20 met gebruikers.
- Uplink `Gi0/24` naar de distributieswitch met daarachter de DHCP-server of relay.
- Alle andere poorten zijn access-poorten.

## Stap 1: globaal activeren

```cisco change
configure terminal
ip dhcp snooping
ip dhcp snooping vlan 10,20
end
```

Zonder de VLAN-opdracht doet de switch niets, ook al staat snooping globaal aan.

## Stap 2: uplink en servers als trusted markeren

```cisco change
configure terminal
interface GigabitEthernet0/24
 ip dhcp snooping trust
end
```

> [!LET OP] Doe dit **voor** je snooping activeert op een bestaand netwerk. Anders worden alle DHCP-antwoorden over de uplink weggegooid en krijgen clients geen adres meer.

## Stap 3: rate-limit op access-poorten (aanbevolen)

```cisco change
configure terminal
interface range GigabitEthernet0/1 - 20
 ip dhcp snooping limit rate 15
end
```

Boven de limiet (berichten per seconde) zet de switch de poort in err-disabled. Kies een waarde die past bij je netwerk.

## Stap 4: Option 82 controleren

Een switch die snooping uitvoert voegt vaak Option 82 (relay agent information) toe. Een DHCP-server of router die dit niet verwacht, kan zulke aanvragen weigeren.

```cisco change
configure terminal
no ip dhcp snooping information option
end
```

> [!VERIFIEER] Of Option 82 standaard wordt toegevoegd en of deze opdracht nodig is, verschilt per platform en server. Test met een client. Gebruik de opdracht alleen als je het probleem aantoont.

## Stap 5: binding-tabel bewaren (optioneel)

```cisco change
configure terminal
ip dhcp snooping database flash:dhcp-snooping.db
end
```

Zonder opslag is de tabel na een herstart leeg tot clients hun lease vernieuwen. Statische hosts staan er nooit in.

> [!VERIFIEER] Opslaglocatie (`flash:`, `bootflash:` of tftp) en opties verschillen per platform.

## Voorbeelduitvoer

```text output
Switch# show ip dhcp snooping binding
MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface
------------------  ---------------  ----------  -------------  ----  --------------------
00:11:22:33:44:55   10.0.10.25       86250       dhcp-snooping  10    GigabitEthernet0/5
Total number of bindings: 1
```

Dit is een voorbeeld.

## Veelvoorkomende fouten

- Snooping activeren zonder trusted uplink: clients krijgen geen adres.
- Vergeten `ip dhcp snooping vlan` in te stellen.
- Te lage rate-limit: een aantal legitieme clients tegelijk (bijvoorbeeld na een stroomstoring) zet de poort uit.
- Een access-point of router met eigen DHCP-server op een untrusted poort aansluiten.

## Controle achteraf

```cisco safe
show ip dhcp snooping
show ip dhcp snooping binding
show ip dhcp snooping statistics
```

---
id: cisco-dai-configureren
title: Cisco Dynamic ARP Inspection (DAI): configureren en valkuilen
category: cisco
subcategory: Layer 2 beveiliging
description: DAI inschakelen op basis van de DHCP Snooping-binding-tabel, trusted poorten en rate-limiting instellen, statische hosts toelaten met een ARP-ACL en de uitvoer lezen.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: ip arp inspection vlan, trust, limit, validate en arp access-list; opties per platform
difficulty: gevorderd
tech: [Cisco IOS, DAI]
tags: [cisco, dai, dynamic arp inspection, ip arp inspection, arp spoofing, arp poisoning, man in the middle, arp access-list, ip arp inspection trust, ip arp inspection limit rate, validate, statisch ip, dhcp snooping binding, layer 2 beveiliging, show ip arp inspection]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-dhcp-snooping-configureren, cisco-port-security-dhcp-snooping-dai, cisco-ip-source-guard, cisco-errdisable-herstel-recovery]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij ARP-spoofing doet een aanvaller zich voor als een ander IP-adres (bijvoorbeeld de gateway) om verkeer af te luisteren. **DAI** controleert ARP-berichten op untrusted poorten tegen de DHCP Snooping-binding-tabel (of een ARP-ACL) en gooit ongeldige berichten weg.

## Voorwaarden

- DHCP Snooping is actief in dezelfde VLAN's en de binding-tabel is gevuld.
- Poorten naar andere switches, routers en servers met statisch IP zijn bewust als trusted of via een ARP-ACL toegelaten.

## Stap 1: DAI voor VLAN's inschakelen

```cisco change
configure terminal
ip arp inspection vlan 10,20
end
```

## Stap 2: trusted poorten

```cisco change
configure terminal
interface GigabitEthernet0/24
 ip arp inspection trust
end
```

> [!LET OP] Controleer eerst de binding-tabel en trusted uplinks voordat je DAI activeert. Staan hosts met een statisch adres niet in de binding-tabel, dan worden hun ARP-berichten geweigerd.

## Stap 3: statische hosts toelaten

```cisco change
configure terminal
arp access-list STATISCH-HOSTS
 permit ip host 10.0.10.5 mac host 0011.2233.4455
exit
ip arp inspection filter STATISCH-HOSTS vlan 10
end
```

Het adres en de naam zijn voorbeelden.

## Stap 4: extra validatie (optioneel)

```cisco change
configure terminal
ip arp inspection validate src-mac dst-mac ip
end
```

Hiermee controleert de switch of het MAC-adres in de Ethernet-header overeenkomt met dat in het ARP-bericht en of het IP-adres geldig is.

> [!VERIFIEER] Welke validatie-opties beschikbaar zijn en of ze samen kunnen, verschilt per platform. Gebruik `ip arp inspection validate ?`.

## Stap 5: rate-limit

Op untrusted poorten geldt standaard een limiet aan het aantal ARP-berichten per seconde; boven die limiet gaat de poort in err-disabled.

```cisco change
configure terminal
interface GigabitEthernet0/5
 ip arp inspection limit rate 30
end
```

> [!VERIFIEER] De standaardlimiet en de eenheid zijn platformafhankelijk; controleer deze met `show ip arp inspection interfaces`.

## Voorbeelduitvoer

```text output
Switch# show ip arp inspection vlan 10

Source Mac Validation      : Disabled
Destination Mac Validation : Disabled
IP Address Validation      : Disabled

 Vlan     Configuration    Operation   ACL Match          Static ACL
 ----     -------------    ---------   ---------          ----------
   10     Enabled          Active

 Vlan     ACL Logging      DHCP Logging      Probe Logging
 ----     -----------      ------------      -------------
   10     Deny             Deny              Off
```

Dit is een voorbeeld; de weergave verschilt per versie.

## Veelvoorkomende fouten

- DAI aanzetten zonder DHCP Snooping: er is geen binding-tabel en alle ARP wordt geweigerd.
- Een uplink of router niet als trusted markeren.
- Server met statisch IP niet in een ARP-ACL zetten.
- Een rate-limit die te laag is voor een poort met veel hosts erachter (bijvoorbeeld een kleine switch).

## Controle achteraf

```cisco safe
show ip arp inspection
show ip arp inspection statistics vlan 10
show ip arp inspection interfaces
show ip dhcp snooping binding
```

---
id: cisco-ip-source-guard
title: Cisco IP Source Guard: IP-spoofing op access-poorten tegengaan
category: cisco
subcategory: Layer 2 beveiliging
description: Basisuitleg en configuratie van IP Source Guard: filteren van verkeer op bron-IP (en MAC) op basis van de DHCP Snooping-binding-tabel, statische bindings en de platformafhankelijke beperkingen.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches); ondersteuning en opties per platform
version: ip verify source, ip source binding; hardware-ondersteuning verschilt
difficulty: gevorderd
tech: [Cisco IOS, IP Source Guard]
tags: [cisco, ip source guard, ipsg, ip verify source, ip source binding, show ip verify source, ip spoofing, bron-ip filter, dhcp snooping binding, layer 2 beveiliging, port-security, access poort]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-dhcp-snooping-configureren, cisco-dai-configureren, cisco-port-security-basis-configuratie]
rights: Privileged EXEC en global configuration
status: unverified
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een client mag alleen verkeer sturen met het IP-adres dat hij via DHCP kreeg. **IP Source Guard** (IPSG) laat per poort alleen verkeer door waarvan het bron-IP (en optioneel het bron-MAC) in de DHCP Snooping-binding-tabel of in een statische binding staat. Dat beperkt IP-spoofing.

> [!VERIFIEER] IPSG is sterk platformafhankelijk (hardwaregeheugen, ondersteunde poorttypen en opties). Controleer in de documentatie van jouw model of en hoe het werkt voordat je het uitrolt.

## Voorwaarden

- DHCP Snooping is ingeschakeld in het VLAN van de poort en de binding-tabel is gevuld.
- De poort is een access-poort naar een eindapparaat (niet een trunk of uplink).

## Configuratie

Filter op bron-IP:

```cisco change
configure terminal
interface GigabitEthernet0/5
 ip verify source
end
```

Filter op bron-IP en bron-MAC (vereist op veel platforms Port Security en Option 82 op de DHCP-server):

```cisco change
configure terminal
interface GigabitEthernet0/5
 ip verify source port-security
end
```

Statische host (geen DHCP):

```cisco change
configure terminal
ip source binding 0011.2233.4455 vlan 10 10.0.10.5 interface GigabitEthernet0/5
end
```

Het adres is een voorbeeld.

## Voorbeelduitvoer

```text output
Switch# show ip verify source
Interface  Filter-type  Filter-mode  IP-address     Mac-address        Vlan
---------  -----------  -----------  -------------  -----------------  ----
Gi0/5      ip           active       10.0.10.25                        10
```

Dit is een voorbeeld; velden verschillen per platform.

## Controleren

```cisco safe
show ip verify source
show ip source binding
show ip dhcp snooping binding
```

## Veelvoorkomende fouten

- IPSG inschakelen zonder DHCP Snooping: de poort laat geen verkeer door omdat er geen binding is.
- Statische hosts vergeten in een statische binding op te nemen.
- IPSG op een uplink of op een poort met meerdere apparaten erachter.
- Aannemen dat IPSG ook andere vormen van spoofing (ARP, MAC) tegenhoudt. Gebruik daarvoor DAI en Port Security.

---
id: cisco-storm-control
title: Cisco storm control: broadcast-, multicast- en unicaststormen begrenzen
category: cisco
subcategory: Layer 2 beveiliging
description: Storm control per poort instellen met drempels voor broadcast, multicast en unicast, de actie (filter, shutdown, trap) kiezen en de status controleren met show storm-control.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches); eenheden en opties per platform
version: storm-control broadcast|multicast|unicast level en action; show storm-control
difficulty: gemiddeld
tech: [Cisco IOS, storm control]
tags: [cisco, storm control, storm-control broadcast level, storm-control multicast, storm-control unicast, storm-control action shutdown, trap, broadcast storm, lus, show storm-control, err-disabled, drempel, percentage, pps, bps]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-errdisable-herstel-recovery, cisco-stp-troubleshooting-topology-changes, cisco-access-poort-sjabloon, cisco-switch-hardening]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een lus, een defecte NIC of een aanval kan een poort overspoelen met broadcast-, multicast- of unicastframes. **Storm control** meet per poort het verkeer van een bepaald type en grijpt in boven een ingestelde drempel, zodat een enkele poort niet het hele netwerk verlamt.

## Configuratie

```cisco change
configure terminal
interface range GigabitEthernet0/1 - 20
 storm-control broadcast level 20
 storm-control multicast level 30
 storm-control action shutdown
end
```

- `level 20` is een drempel in procenten van de poortcapaciteit. Optioneel geef je een tweede (lagere) waarde op waarbij de maatregel weer wordt opgeheven.
- Op sommige platforms kan een drempel ook in pakketten per seconde (`level pps ...`) of bits per seconde (`level bps ...`) worden ingesteld.
- Standaard filtert de poort verkeer boven de drempel (dropt het). Met `action shutdown` gaat de poort in err-disabled. Met `action trap` stuurt de switch een melding (SNMP-trap).

> [!VERIFIEER] Exacte syntaxis, eenheden en beschikbare acties verschillen per platform en versie. Controleer met `storm-control broadcast level ?` en `storm-control action ?`.

## Waarden kiezen

- Meet eerst het normale verkeer. Een drempel te dicht bij normaal verkeer veroorzaakt valse alarmen.
- Een te hoge drempel beschermt niet tegen een storm.
- Multicast-drempels kunnen legitiem verkeer (IPTV, bepaalde voice- of videodiensten) treffen; kies bewust.
- Op uplinks gebruik je vaak geen storm control, of juist hogere drempels.

## Controleren

```cisco safe
show storm-control
show storm-control broadcast
show interfaces GigabitEthernet0/1 counters
```

```text output
Switch# show storm-control broadcast
Interface  Filter State   Upper        Lower        Current
---------  -------------  -----------  -----------  ----------
Gi0/1      Forwarding     20.00%       20.00%       0.00%
```

Dit is een voorbeeld; velden en weergave verschillen per versie. In de toestand `Forwarding` is er geen overschrijding; bij een storm verschijnt een andere toestand (bijvoorbeeld blocking of err-disabled).

## Herstellen na shutdown

```cisco change
configure terminal
errdisable recovery cause storm-control
errdisable recovery interval 300
end
```

Of handmatig met `shutdown` en `no shutdown` op de poort, nadat je de oorzaak hebt gevonden.

## Veelvoorkomende fouten

- Storm control als vervanging voor het oplossen van een lus beschouwen. Het dempt de gevolgen, maar de lus blijft bestaan.
- Een te lage drempel op poorten met een server die veel multicast of broadcast verstuurt.
- Vergeten dat een legitieme grote broadcastbron (bijvoorbeeld bij een back-upjob via Wake-on-LAN) kan worden geblokkeerd.

## Controle achteraf

```cisco safe
show storm-control
show interfaces status err-disabled
show logging | include STORM
```

---
id: cisco-svi-switch-beheerinterface
title: Cisco switch beheren via een SVI: IP-adres, gateway en toegang
category: cisco
subcategory: Beheer
description: Hoe je een Layer 2-switch bereikbaar maakt met een SVI (interface vlan), standaardgateway, beheer-VLAN en veilige toegang, plus waarom de SVI soms down/down blijft.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switches)
version: interface vlan, ip address, ip default-gateway; Layer 3-switches gebruiken ip route
difficulty: beginner
tech: [Cisco IOS, SVI]
tags: [cisco, svi, interface vlan, beheer ip, management vlan, beheer-vlan, ip default-gateway, switch bereikbaar maken, ssh, telnet, vlan 99, show ip interface brief, up down, line protocol, standaardgateway]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-vlan-aanmaken-toewijzen, cisco-switch-hardening, cisco-layer3-switch-ip-routing-svi, cisco-ssh-aaa-tacacs-radius-beheer, cisco-trunk-uplink-sjabloon]
rights: Privileged EXEC en global configuration; console-toegang aanbevolen
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Layer 2-switch heeft geen IP-adres nodig om verkeer te schakelen, maar wel om op afstand te beheren (SSH, SNMP, ping). Dat IP-adres staat op een **SVI** (Switch Virtual Interface), een virtuele interface voor een VLAN. Gebruik daarvoor een apart beheer-VLAN in plaats van VLAN 1.

## Stap 1: beheer-VLAN aanmaken

```cisco change
configure terminal
vlan 99
 name BEHEER
exit
```

Zorg dat VLAN 99 op de trunk naar de rest van het netwerk is toegestaan (zie het trunk-sjabloon) en, indien nodig, op een access-poort voor een beheer-pc.

## Stap 2: SVI configureren

```cisco change
configure terminal
interface vlan 99
 description Beheer
 ip address 10.0.99.11 255.255.255.0
 no shutdown
exit
ip default-gateway 10.0.99.1
end
```

- Adres en gateway zijn voorbeelden.
- Op een Layer 2-switch is `ip default-gateway` de manier om buiten het eigen subnet te komen. Op een Layer 3-switch met `ip routing` gebruik je een standaardroute (`ip route 0.0.0.0 0.0.0.0 10.0.99.1`).

## Waarom blijft de SVI down?

Een SVI komt pas op `up/up` als:

1. het VLAN bestaat in de VLAN-database,
2. er minstens een actieve poort in dat VLAN is (een access-poort die up is, of een trunk die het VLAN doorlaat),
3. de SVI niet administratief uit staat (`shutdown`).

```cisco safe
show ip interface brief
show vlan brief
show interfaces trunk
```

```text output
Switch# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
Vlan99                 10.0.99.11      YES manual up                    up
GigabitEthernet0/24    unassigned      YES unset  up                    up
```

Dit is een voorbeeld.

## Toegang beveiligen

Beperk het beheer tot het beheer-VLAN en gebruik SSH in plaats van Telnet. Zie het artikel over hardening en dat over SSH. Sla de configuratie op:

```cisco change
copy running-config startup-config
```

## Veelvoorkomende fouten

- SVI aanmaken in een VLAN dat niet bestaat of dat nergens actief is: status `down/down`.
- Beheer-VLAN niet toegestaan op de uplink: de switch is niet bereikbaar.
- Op een Layer 2-switch twee SVI's met IP-adres verwachten die allebei routeren; dat doet alleen een Layer 3-switch.
- Beheerverkeer in VLAN 1 laten staan, samen met gebruikers.
- Het IP-adres wijzigen via SSH zonder fallback: de verbinding valt weg.

## Controle achteraf

```cisco safe
ping 10.0.99.1
show ip interface brief
show running-config interface vlan 99
```

---
id: cisco-inter-vlan-routing-troubleshooting
title: Cisco inter-VLAN routing troubleshooting: verkeer tussen VLAN's werkt niet
category: cisco
subcategory: Inter-VLAN
description: Diagnosepad voor het geval dat hosts in verschillende VLAN's elkaar niet bereiken: gateway, VLAN-toewijzing, trunk, SVI of subinterface, ip routing en terugroute, met de commando's per stap.
kind: troubleshooting
platform: Cisco IOS en IOS XE (Catalyst-switches en routers)
version: Geldt voor router-on-a-stick en Layer 3-switch met SVI's
difficulty: gemiddeld
tech: [Cisco IOS, inter-VLAN routing]
tags: [cisco, inter-vlan routing, router on a stick, svi, layer 3 switch, ip routing, gateway, standaardgateway, vlan bereikt elkaar niet, ping tussen vlans, subinterface, encapsulation dot1q, show ip route, diagnose]
wp: [B1-K2-W2, B1-K1-W1]
related: [cisco-router-subinterfaces-inter-vlan, cisco-layer3-switch-ip-routing-svi, cisco-l2-troubleshooting-diagnosepad, cisco-show-vlan-trunk-status, cisco-trunk-allowed-vlan-beheren]
rights: Privileged EXEC
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Symptoom

Host A in VLAN 10 kan zijn gateway pingen, maar niet host B in VLAN 20. Of een host bereikt zelfs de eigen gateway niet.

## Werkwijze van laag naar hoog

### Stap 1: host

- Heeft de host een correct IP-adres, subnetmasker en standaardgateway in het eigen VLAN?
- Is de gateway het IP-adres van de SVI of subinterface van dit VLAN?

### Stap 2: poort en VLAN

```cisco safe
show interfaces status
show vlan brief
show mac address-table interface GigabitEthernet0/5
```

Zit de poort in het juiste VLAN en wordt het MAC-adres van de host in dat VLAN geleerd?

### Stap 3: trunk naar de router of Layer 3-switch

```cisco safe
show interfaces trunk
```

Staat de trunk op `trunking` en staan beide VLAN's in `allowed` en `forwarding`? Bij router-on-a-stick moet de subinterface op de router dezelfde dot1Q-id gebruiken.

### Stap 4: gateway-interface

Op een Layer 3-switch:

```cisco safe
show ip interface brief
show ip interface vlan 10
show running-config | include ip routing
```

Staan beide SVI's op `up/up` en is `ip routing` aanwezig? Zonder `ip routing` routeert een Layer 3-switch niet.

Op een router met subinterfaces:

```cisco safe
show ip interface brief
show running-config interface GigabitEthernet0/0.10
```

Hebben de subinterfaces `encapsulation dot1Q <vlan>` en een IP-adres, en staat de fysieke interface op `no shutdown`?

### Stap 5: routetabel

```cisco safe
show ip route
show ip route connected
ping 10.0.20.1
```

Beide subnetten horen als `C` (connected) in de routetabel te staan. Pingt de host andere VLAN's niet, kijk dan of een ACL of firewall het blokkeert:

```cisco safe
show ip access-lists
show running-config interface vlan 20
```

### Stap 6: terugroute en doelhost

- Heeft de doelhost een gateway, en is die goed? Een host zonder gateway ontvangt wel verkeer uit het eigen VLAN maar kan niet terug.
- Blokkeert de firewall op de doelhost (bijvoorbeeld Windows Firewall bij ICMP)?

## Voorbeelduitvoer

```text output
Switch# show ip route connected
C        10.0.10.0/24 is directly connected, Vlan10
C        10.0.20.0/24 is directly connected, Vlan20
```

Dit is een voorbeeld.

## Veelvoorkomende fouten

- `ip routing` ontbreekt op de Layer 3-switch.
- SVI blijft down omdat er geen actieve poort in het VLAN is.
- VLAN niet toegestaan op de trunk naar de router.
- Subinterface met een verkeerde dot1Q-id of ontbrekend IP-adres.
- Hosts met de verkeerde standaardgateway (bijvoorbeeld een oud DHCP-bereik).
- Een ACL op de SVI die verkeer tussen VLAN's blokkeert.

## Controle achteraf

```cisco safe
ping 10.0.20.10
traceroute 10.0.20.10
```

> [!VERIFIEER] Op sommige Layer 3-switches kun je bij `ping` een bron-VLAN of bron-IP kiezen (`ping <doel> source <ip of interface>`). Controleer de syntaxis met `ping ?`.

---
id: cisco-routed-poort-no-switchport-l3
title: Cisco Layer 3-switch: routed poort (no switchport) en uplink naar router
category: cisco
subcategory: Inter-VLAN
description: Hoe je een poort op een Layer 3-switch omzet naar een gerouteerde poort met een eigen IP-adres, wanneer dat beter is dan een SVI of trunk, en hoe je dit controleert.
kind: procedure
platform: Cisco IOS en IOS XE (Layer 3-capabele Catalyst-switches)
version: no switchport, ip address; vereist ip routing
difficulty: gemiddeld
tech: [Cisco IOS, Layer 3 switching]
tags: [cisco, routed port, no switchport, layer 3 switch, ip routing, uplink, point-to-point, ip address op interface, show interfaces switchport, show ip interface brief, gerouteerde poort, p2p link, router naar switch]
wp: [B1-K2-W1, P2-K1-W1]
related: [cisco-layer3-switch-ip-routing-svi, cisco-statische-routes-default-route, cisco-ospfv2-single-area-config, cisco-inter-vlan-routing-troubleshooting]
rights: Privileged EXEC en global configuration
status: practice
errorcodes: []
source: Cisco IOS Command Reference van het gebruikte platform | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een Layer 3-switch is elke poort standaard een switchport (Layer 2). Met `no switchport` verander je hem in een **gerouteerde poort**: de poort krijgt rechtstreeks een IP-adres, zoals een routerinterface. Gebruik dit voor point-to-point-links naar een router, firewall of andere Layer 3-switch, zonder VLAN en zonder STP op die link.

## Wanneer gebruik je dit?

- Uplink van een Layer 3-distributieswitch naar de core of naar een firewall.
- Kleine routed transfer-netwerken tussen twee Layer 3-apparaten.
- Je wilt geen VLAN en geen trunk op de link.

## Configuratie

```cisco change
configure terminal
ip routing
interface GigabitEthernet0/48
 no switchport
 description Uplink naar firewall
 ip address 10.255.0.2 255.255.255.252
 no shutdown
exit
ip route 0.0.0.0 0.0.0.0 10.255.0.1
end
```

- `ip routing` moet aanstaan (zie het artikel over Layer 3-switches).
- Adressen zijn voorbeelden. Een /30 is gebruikelijk voor een link tussen twee apparaten.

## Verschil met een SVI-uplink

| | Routed poort | SVI met trunk |
|---|---|---|
| VLAN nodig | Nee | Ja |
| STP op de link | Nee | Ja |
| Aantal subnetten | Een per poort | Meerdere via VLAN's |
| Past bij | P2P-links naar router/firewall | VLAN's die over de link lopen |

## Controleren

```cisco safe
show interfaces GigabitEthernet0/48 switchport
show ip interface brief
show ip route
```

```text output
Switch# show interfaces GigabitEthernet0/48 switchport
Name: Gi0/48
Switchport: Disabled
```

Dit is een voorbeeld; `Switchport: Disabled` bevestigt de gerouteerde poort.

## Terug naar een switchport

```cisco change
configure terminal
interface GigabitEthernet0/48
 no ip address
 switchport
end
```

> [!LET OP] Na `switchport` krijgt de poort weer Layer 2-instellingen (meestal `dynamic auto`). Stel de modus en het VLAN daarna expliciet in. Eerdere switchport-instellingen kunnen bij `no switchport` zijn verdwenen.

## Veelvoorkomende fouten

- `no switchport` op een Layer 2-only switch: de opdracht bestaat niet.
- Vergeten `ip routing`.
- Een routed poort in een VLAN verwachten te kunnen plaatsen.
- Een /30-adres aan beide kanten niet in hetzelfde subnet.

## Controle achteraf

```cisco safe
ping 10.255.0.1
show ip route 0.0.0.0
show running-config interface GigabitEthernet0/48
```

