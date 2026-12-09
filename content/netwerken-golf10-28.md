---
id: ansible-inventaris-netwerkapparatuur
title: Een Ansible-inventaris voor netwerkapparatuur opzetten
category: netwerken
subcategory: Automatisering
description: Laat zien hoe je een Ansible-inventaris maakt voor switches en routers met groepen, network_os en verbindingsinstellingen, en hoe je met een eerste playbook de versie van alle apparaten ophaalt.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Ansible, Automatisering, Cisco]
tags: [ansible, inventaris, network-cli, ansible-network-os, group-vars, ios-facts, playbook, ansible-vault, netwerkautomatisering]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Ansible-documentatie | https://docs.ansible.com/ansible/latest/network/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De basis leggen om netwerkapparatuur met Ansible te beheren.

## Voorbereiding

```bash
python3 -m pip install ansible
ansible-galaxy collection install cisco.ios
```

## Inventaris

`inventory.yml`:

```yaml
all:
  children:
    switches:
      hosts:
        sw-kern-01:
          ansible_host: 10.0.99.2
        sw-verd1-01:
          ansible_host: 10.0.99.11
    routers:
      hosts:
        rtr-01:
          ansible_host: 10.0.99.1
```

`group_vars/all.yml`:

```yaml
ansible_connection: ansible.netcommon.network_cli
ansible_network_os: cisco.ios.ios
ansible_user: ansible
ansible_password: "{{ vault_ansible_password }}"
```

Zet het wachtwoord in een versleuteld bestand met `ansible-vault create group_vars/vault.yml`.

## Eerste playbook

`versies.yml`:

```yaml
- name: Versies ophalen
  hosts: all
  gather_facts: false
  tasks:
    - name: Facts verzamelen
      cisco.ios.ios_facts:
        gather_subset: min
    - name: Versie tonen
      ansible.builtin.debug:
        msg: "{{ inventory_hostname }}: {{ ansible_net_version }}"
```

```bash
ansible-playbook -i inventory.yml versies.yml --ask-vault-pass
```

## Tips

- Begin met alleen-lezen-taken voordat je wijzigingen automatiseert.
- Gebruik `--check --diff` om te zien wat een wijzigend playbook zou doen.

## Controle achteraf

- Het playbook toont voor elk apparaat de softwareversie, zonder fouten.
---
id: netmiko-python-script-show-commando
title: Met Python en Netmiko show-commando's op meerdere switches uitvoeren
category: netwerken
subcategory: Automatisering
description: Een Python-script dat met Netmiko inlogt op een lijst switches, een show-commando uitvoert en de uitvoer per apparaat opslaat, met foutafhandeling en zonder wachtwoorden in de code.
kind: script
platform: Python, Windows, Linux
difficulty: gemiddeld
tech: [Netwerken, Python, Automatisering, SSH]
tags: [netmiko, python, ssh, show-commando, automatisering, getpass, cisco-ios, uitvoer-opslaan, netwerkscript]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Netmiko | https://github.com/ktbyers/netmiko | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel dezelfde informatie van veel apparaten verzamelen, bijvoorbeeld voor een inventarisatie of storing.

## Installeren

```bash
python -m pip install netmiko
```

## Script

`show_alles.py`:

```python
from getpass import getpass
from pathlib import Path
from netmiko import ConnectHandler
from netmiko.exceptions import NetmikoAuthenticationException, NetmikoTimeoutException

APPARATEN = ["10.0.99.2", "10.0.99.11", "10.0.99.12"]
COMMANDO = "show interfaces status"

gebruiker = input("Gebruikersnaam: ")
wachtwoord = getpass("Wachtwoord: ")
map_uitvoer = Path("uitvoer")
map_uitvoer.mkdir(exist_ok=True)

for ip in APPARATEN:
    apparaat = {
        "device_type": "cisco_ios",
        "host": ip,
        "username": gebruiker,
        "password": wachtwoord,
    }
    try:
        with ConnectHandler(**apparaat) as verbinding:
            naam = verbinding.find_prompt().strip("#>")
            uitvoer = verbinding.send_command(COMMANDO)
        (map_uitvoer / f"{naam}.txt").write_text(uitvoer, encoding="utf-8")
        print(f"OK   {ip} ({naam})")
    except NetmikoAuthenticationException:
        print(f"FOUT {ip}: inloggen mislukt")
    except NetmikoTimeoutException:
        print(f"FOUT {ip}: niet bereikbaar")
```

## Toelichting

- Het wachtwoord wordt gevraagd en staat niet in het script.
- Per apparaat komt een tekstbestand in de map `uitvoer`.
- Eén onbereikbaar apparaat stopt het script niet.
- Voor andere merken past alleen `device_type` aan (bijvoorbeeld `aruba_aoscx`, `juniper_junos`).

## Controle achteraf

- Voor elk bereikbaar apparaat staat een bestand met de verwachte uitvoer in de map `uitvoer`.
---
id: netconf-restconf-yang-concept
title: NETCONF, RESTCONF en YANG: gestructureerd beheer van netwerkapparatuur
category: netwerken
subcategory: Automatisering
description: Legt uit waarom tekstuele CLI-uitvoer lastig te automatiseren is, hoe YANG-datamodellen de structuur van configuratie beschrijven en hoe NETCONF en RESTCONF die gegevens uitwisselen.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, Automatisering, NETCONF, YANG]
tags: [netconf, restconf, yang, datamodel, xml, json, poort-830, candidate-config, netwerkautomatisering]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 6241 | https://datatracker.ietf.org/doc/html/rfc6241 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe moderne netwerkautomatisering werkt zonder CLI-uitvoer te hoeven ontleden.

## Het probleem met de CLI

Scripts die `show`-uitvoer lezen, breken als een fabrikant de opmaak wijzigt. Ook is het lastig om veilig meerdere wijzigingen tegelijk door te voeren en bij een fout alles terug te draaien.

## De onderdelen

| Onderdeel | Rol |
| --- | --- |
| **YANG** | Taal om datamodellen te beschrijven: welke instellingen bestaan, van welk type, met welke grenzen |
| **NETCONF** | Protocol over SSH (poort 830) om configuratie en status als XML op te halen en te wijzigen |
| **RESTCONF** | Zelfde idee via HTTPS met REST-methoden, in XML of JSON |

## Voordelen van NETCONF

- **Transacties:** wijzigingen worden eerst in een kandidaatconfiguratie gezet en pas na `commit` actief. Mislukt iets, dan wordt niets doorgevoerd.
- **Validatie:** het apparaat controleert tegen het YANG-model voordat het iets toepast.
- **Gestructureerde gegevens:** geen tekst ontleden.

## Modellen

- **Leveranciersmodellen:** bevatten alle functies van één merk.
- **Standaardmodellen** (IETF, OpenConfig): dezelfde structuur over merken heen, maar niet altijd volledig.

## Voorbeeld RESTCONF

```bash
curl -k -u beheer -H "Accept: application/yang-data+json" \
  https://10.0.99.2/restconf/data/ietf-interfaces:interfaces
```

## Controle achteraf

- Kun je uitleggen waarom een transactie via NETCONF veiliger is dan een reeks CLI-commando's?
---
id: capaciteitsplanning-netwerk-werkwijze
title: Capaciteitsplanning voor het netwerk: van meting naar uitbreidingsadvies
category: netwerken
subcategory: Netwerkontwerp
description: Een werkwijze om met historische metingen van links, PoE, adressen en poorten te voorspellen wanneer uitbreiding nodig is, met drempels en een eenvoudige trendberekening.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Monitoring, Capaciteit]
tags: [capaciteitsplanning, trend, groei, drempel, 95e-percentiel, poe-budget, dhcp-scope, poortgebruik, uitbreiding]
wp: [B1-K2-W2, P2-K1-W1, P2-K2-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Uitbreidingen op tijd plannen en onderbouwen, in plaats van pas te reageren als er klachten zijn.

## Wat je meet

| Middel | Meting | Drempel voor actie (richtwaarde) |
| --- | --- | --- |
| WAN- en uplinks | 95e percentiel per maand | 70 % van de capaciteit |
| Switchpoorten | Aantal gebruikte poorten per kast | 85 % |
| PoE-budget | Gebruikt vermogen per switch | 80 % |
| DHCP-scopes | Gebruikte adressen | 80 % |
| Wifi | Clients per access point op drukke momenten | Afhankelijk van type, vaak 30–50 |
| Firewall | Sessies, CPU, doorvoer | 70 % |

## Trend bepalen

1. Verzamel minstens 6 tot 12 maanden aan metingen.
2. Bereken de groei per maand. Een eenvoudige schatting:

```text
maanden tot drempel = (drempel − huidig gebruik) / groei per maand
```

Voorbeeld: uplink van 1 Gbit/s, nu 500 Mbit/s, groei 25 Mbit/s per maand, drempel 700 Mbit/s → (700 − 500) / 25 = 8 maanden.

3. Houd rekening met de levertijd en het budgetjaar.

## Ook meenemen

- Geplande veranderingen: nieuwe afdeling, cloudmigratie, meer videovergaderen.
- Seizoenen: drukte bij jaarafsluiting of het begin van een schooljaar.

## Rapporteren

Per middel: huidige stand, trend, verwachte datum van de drempel, voorgestelde maatregel en kosten.

## Controle achteraf

- Vergelijk na een halfjaar de voorspelling met de werkelijkheid en stel de methode bij.
---
id: netwerk-kpi-beschikbaarheid-mttr
title: KPI's voor netwerkbeheer: beschikbaarheid, MTTR en meer
category: netwerken
subcategory: Monitoring
description: Legt uit hoe je beschikbaarheid in procenten berekent en wat dat in downtime betekent, wat MTTR en MTBF zijn en welke andere KPI's een netwerkteam kan rapporteren.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Monitoring, Beheer]
tags: [kpi, beschikbaarheid, uptime, mttr, mtbf, sla, negens, rapportage, servicemanagement]
wp: [B1-K2-W1, B1-K3-W2, P2-K2-W1]
status: general
source: ITIL | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Prestaties van het netwerk meetbaar maken en afspraken in een SLA begrijpen.

## Beschikbaarheid

```text
beschikbaarheid (%) = (afgesproken tijd − downtime) / afgesproken tijd × 100
```

| Beschikbaarheid | Toegestane downtime per jaar | Per maand |
| --- | --- | --- |
| 99 % | ca. 3,65 dagen | ca. 7,3 uur |
| 99,5 % | ca. 1,8 dagen | ca. 3,6 uur |
| 99,9 % | ca. 8,8 uur | ca. 44 minuten |
| 99,99 % | ca. 53 minuten | ca. 4,4 minuten |

Let op: de *afgesproken tijd* kan 24×7 zijn of alleen kantooruren. Gepland onderhoud telt vaak niet mee.

## Hersteltijden

- **MTTR (Mean Time To Repair/Restore):** gemiddelde tijd van storing tot herstel.
- **MTBF (Mean Time Between Failures):** gemiddelde tijd tussen storingen.
- **MTTD (Mean Time To Detect):** gemiddelde tijd tot de storing wordt opgemerkt. Goede monitoring verkort deze.

## Andere bruikbare KPI's

- Aantal incidenten per maand, ingedeeld naar oorzaak.
- Percentage changes zonder incident.
- Percentage apparaten met actuele firmware.
- Capaciteit van kritieke links (95e percentiel).

## Valkuilen

- Alleen meten wat makkelijk meetbaar is, terwijl gebruikers iets anders ervaren.
- Een KPI belonen die ander gedrag veroorzaakt (bijvoorbeeld tickets snel sluiten zonder oplossing).

## Controle achteraf

- Reken voor één maand de beschikbaarheid van de internetverbinding uit en vergelijk die met de SLA.
---
id: incidentrapport-netwerkstoring-sjabloon
title: Sjabloon: incidentrapport voor een netwerkstoring
category: netwerken
subcategory: Change en incident
description: Een invulbaar sjabloon voor een incidentrapport na een netwerkstoring, met tijdlijn, impact, oorzaak, genomen maatregelen en vervolgacties.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Incidentbeheer, Documentatie]
tags: [incidentrapport, sjabloon, tijdlijn, impact, oorzaak, vervolgacties, storing, communicatie, documentatie]
wp: [B1-K2-W1, B1-K3-W2, P2-K2-W2]
status: general
source: ITIL | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een storing vastleggen wat er gebeurde, zodat anderen het begrijpen en herhaling wordt voorkomen.

## Sjabloon

```text
INCIDENTRAPPORT

Ticketnummer:
Titel:
Opgesteld door:                  Datum:
Ernst: kritiek / hoog / gemiddeld / laag

1. SAMENVATTING (2-3 zinnen)
   Wat was er aan de hand, hoe lang, en wat was het gevolg?

2. IMPACT
   Getroffen diensten:
   Getroffen gebruikers/locaties:
   Duur van de impact: van [datum tijd] tot [datum tijd]

3. TIJDLIJN (alle tijden in dezelfde tijdzone)
   [tijd]  Eerste melding / alarm
   [tijd]  Onderzoek gestart door
   [tijd]  Oorzaak gevonden
   [tijd]  Tijdelijke oplossing toegepast
   [tijd]  Dienst hersteld
   [tijd]  Gebruikers geïnformeerd

4. OORZAAK
   Directe oorzaak:
   Onderliggende oorzaak (zie oorzaakanalyse):

5. OPLOSSING
   Wat is gedaan om de dienst te herstellen?

6. WAT GING GOED / WAT KAN BETER
   - Detectie:
   - Communicatie:
   - Herstel:

7. VERVOLGACTIES
   | Actie | Eigenaar | Deadline | Status |
   |       |          |          |        |

8. BIJLAGEN
   Logregels, grafieken, configuratiewijzigingen.
```

## Tips

- Schrijf feitelijk en zonder schuldvraag: het gaat om het verbeteren van het proces.
- Leg tijden direct tijdens de storing vast, achteraf is dat lastig te reconstrueren.

## Controle achteraf

- Elke vervolgactie heeft een eigenaar en een deadline, en staat in het ticketsysteem.
