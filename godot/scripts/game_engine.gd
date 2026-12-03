extends RefCounted
class_name GameEngine

signal changed

const STARTING_CASH := 500
const TURN_ALLOWANCE := 300
const WORK_INCOME := 200
const TICKET_BUY_PRICE := 200
const TICKET_PAIR_PRICE := 300
const TICKET_SELL_PRICE := 100
const TROUBLE_FEE := 100
const KEY_FEE := 100

var players: Array[Dictionary] = []
var current_player_index := 0
var round_number := 1
var turn_state := "setup"
var log_text := ""
var ticket_deck: Array[Dictionary] = []
var jackpot := {"cash": 200, "tickets": [], "keys": [], "special_memories": []}
var locations: Dictionary = {}
var location_order: Array[String] = []
var pending_move: Dictionary = {}
var pending_adventure := false
var endgame_active := false
var game_over := false
var winner_index := -1
var turn_number := 0
var _rng := RandomNumberGenerator.new()

const TICKET_PAIRS := [
    ["Abidjan","Colombo"],["Acapulco","Rome"],["Addis Ababa","Athens"],["Adelaide","Vancouver"],
    ["Antananarivo","Greenland"],["Antarctic Peninsula","Port Moresby"],["Baghdad","Ho Chi Minh City"],
    ["Bangkok","New Orleans"],["Belgrade","Kalgoorlie"],["Berlin","Buenos Aires"],["Bogota","Melbourne"],
    ["Boston","Barcelona"],["Brasilia","Budapest"],["Brisbane","Bombay"],["Cairo","Tahiti"],
    ["Calgary","Johannesburg"],["Canton","New York"],["Cape Town","San Francisco"],
    ["Casablanca","Kuala Lumpur"],["Chicago","Alexandria"],["Darwin","Northwest Territories"],
    ["Denver","Brussels"],["Fiji","Rio de Janeiro"],["Glasgow","Leningrad"],["Guadalajara","Atlanta"],
    ["Hanoi","Jerusalem"],["Havana","Warsaw"],["Helsinki","Lisbon"],["Hobart","Hawaii"],
    ["Istanbul","Auckland"],["Jakarta","Kinshasa"],["Kathmandu","Lagos"],["Kiev","Guatemala City"],
    ["La Paz","Dallas"],["London","Philadelphia"],["Los Angeles","Canberra"],["Madrid","Karachi"],
    ["Majorca","Tokyo"],["Mexico City","Algiers"],["Miami","Montevideo"],["Monte Carlo","Seychelles"],
    ["Montreal","Copenhagen"],["Moscow","Madras"],["Munich","Manila"],["Nairobi","St. Louis"],
    ["Osaka","Sao Paulo"],["Oslo","Taipei"],["Paris","Las Vegas"],["Peking","Dar-es-Salaam"],
    ["Perth","Calcutta"],["Prague","Quito"],["Rangoon","Caracas"],["Riyadh","Queen Maud Land"],
    ["San Diego","Yokohama"],["San Jose","Minneapolis"],["Seattle","Amsterdam"],["Seoul","Damascus"],
    ["Siberia","Santiago"],["Singapore","Florence"],["Stockholm","Tunis"],["Sun City","Sydney"],
    ["Teheran","Dublin"],["Toronto","Macao"],["Tripoli","Lima"],["Vienna","Delhi"],
    ["Washington","Shanghai"],["West Indies","Mar del Plata"],["Wilkes Land","Reykjavik"],
    ["Winnipeg","Khartoum"],["Zurich","Hong Kong"]
]
const CITY_KEYS := ["Cairo","Hong Kong","London","Los Angeles","New York","Paris","Rio de Janeiro","Sydney","Tokyo","Toronto"]
const CONTINENTS := ["Africa","Asia","Europe","North America","Oceania","South America"]

# This network is explicitly a mechanics fixture, not the authentic board map.
func _init() -> void:
    _rng.randomize()
    _load_test_board()

func _load_test_board() -> void:
    locations = {
        "home": _loc("Home (test start)", "home", 0, ["regional"], "Europe", false),
        "regional": _loc("Regional Test Stop", "regional_city", 0, ["home","national"], "Europe", false),
        "national": _loc("National Test Stop", "national_city", 100, ["regional","continental"], "Europe", false),
        "continental": _loc("Continental Test Stop", "continental_city", 100, ["national","keycity"], "Europe", false),
        "keycity": _loc("Key City Test Stop", "key_city", 200, ["continental","gambling"], "Europe", true),
        "gambling": _loc("Gambling Test Stop", "gambling_city", 100, ["keycity","wasteland"], "Europe", false),
        "wasteland": _loc("Wasteland Test Stop", "wasteland", 100, ["gambling","trouble"], "Europe", false),
        "trouble": _loc("Trouble Spot Test Stop", "trouble_spot", 100, ["wasteland"], "Europe", false),
        "tropical": _loc("Tropical Test Island", "tropical_island", 100, ["home"], "Oceania", false),
        "cruise": _loc("Cruise Test Island", "cruise_island", 0, ["home"], "Oceania", false)
    }
    location_order = ["home","regional","national","continental","keycity","gambling","wasteland","trouble","tropical","cruise"]

func _loc(n: String, t: String, c: int, links: Array, continent: String, red: bool) -> Dictionary:
    return {"name":n,"type":t,"cost":c,"overland":links,"continent":continent,"red_dot":red}

func _build_decks() -> void:
    ticket_deck.clear()
    for i in range(TICKET_PAIRS.size()):
        ticket_deck.append({"id":i+1,"a":TICKET_PAIRS[i][0],"b":TICKET_PAIRS[i][1]})
    ticket_deck.shuffle()

func new_game(names: Array[String]) -> void:
    players.clear()
    _build_decks()
    current_player_index = 0
    round_number = 1
    turn_number = 0
    jackpot = {"cash":200,"tickets":[],"keys":[],"special_memories":[]}
    endgame_active = false
    game_over = false
    winner_index = -1
    log_text = ""
    for i in range(clampi(names.size(), 2, 6)):
        players.append({
            "name":names[i],"cash":STARTING_CASH,"tickets":[],"keys":[],"memories":[],
            "special_memories":0,"location":"home","home":"","is_ai":false,
            "turns_taken":0,"allowance_claimed":false,"pending_destination":"",
            "pending_water_destination":"","deported":false
        })
    turn_state = "ready"
    log("New game: %d players. Test board only; original route map not yet digitised." % players.size())
    changed.emit()

func current_player() -> Dictionary:
    if players.is_empty():
        return {}
    return players[current_player_index]

func log(message: String) -> void:
    log_text += "• " + message + "\n"
    if log_text.length() > 9000:
        log_text = log_text.right(7000)

func legal_destinations(start: String, max_steps: int) -> Array[String]:
    var distances := _distances(start, max_steps)
    var result: Array[String] = []
    for id in distances:
        if id != start and distances[id] > 0:
            result.append(id)
    result.sort()
    return result

func _distances(start: String, max_steps: int) -> Dictionary:
    var distances := {start:0}
    var queue: Array[String] = [start]
    while not queue.is_empty():
        var id = queue.pop_front()
        var d: int = distances[id]
        if d >= max_steps:
            continue
        for next_id in locations[id].overland:
            if not distances.has(next_id):
                distances[next_id] = d + 1
                queue.append(next_id)
    return distances

func begin_overland_roll() -> Dictionary:
    if turn_state != "ready":
        return {}
    var face = _rng.randi_range(1, 12)
    if face <= 10:
        pending_move = {"kind":"overland","steps":face}
        turn_state = "movement_pending"
        log("Movement die: %d. Choose a legal destination up to %d links away." % [face, face])
        changed.emit()
        return {"kind":"move","steps":face,"destinations":legal_destinations(current_player().location, face)}
    if face == 11:
        log("Movement die: X. Pay $100 to the Travel Agent; turn ends.")
        _pay_travel_agent(TROUBLE_FEE)
        finish_turn()
        return {"kind":"trouble"}
    log("Movement die: airplane. Draw one free Airline Ticket; no movement.")
    draw_ticket()
    finish_turn()
    return {"kind":"airplane"}

func move_to(destination: String) -> bool:
    if turn_state != "movement_pending":
        return false
    var p = current_player()
    var options = legal_destinations(p.location, int(pending_move.get("steps",0)))
    if not options.has(destination):
        log("That destination is not reachable on the current roll.")
        return false
    p.location = destination
    pending_move.clear()
    turn_state = "resolving"
    log("%s travelled to %s." % [p.name, locations[destination].name])
    resolve_landing(destination)
    if turn_state == "resolving":
        turn_state = "ready"
        finish_turn()
    changed.emit()
    return true

func resolve_landing(location_id: String) -> void:
    var p = current_player()
    var loc = locations[location_id]
    var cost: int = int(loc.cost)
    if location_id == p.home:
        cost = 0
    if cost > 0:
        pay_or_deport(cost, "landing expenses")
        if game_over:
            return
    match loc.type:
        "regional_city":
            log("Regional City: turn ends.")
        "national_city":
            log("National City: turn continues.")
        "continental_city":
            log("Continental City: Memory reward requires the original chart; not awarded on test map.")
        "key_city":
            log("Key City: Adventure and city KEY challenge require original card/board data.")
        "gambling_city":
            log("Gambling City: Jackpot is $%d. Gamble action is available in the next rules milestone." % jackpot.cash)
        "tropical_island":
            p.special_memories += 1
            log("Tropical Island: received one Special Memory.")
        "wasteland":
            var n = p.tickets.size()
            for ticket in p.tickets:
                ticket_deck.append(ticket)
            p.tickets.clear()
            log("Wasteland: surrendered %d Airline Ticket(s) to the Travel Agent." % n)
            log("Wasteland ends the turn.")
        "trouble_spot":
            log("Trouble Spot: turn ends.")
        "cruise_island":
            log("Cruise Island: water voyage continuation is not yet active; turn ends.")
    _check_bump(location_id, current_player_index)

func _check_bump(location_id: String, mover_index: int) -> void:
    for i in range(players.size()):
        if i != mover_index and players[i].location == location_id:
            log("%s was bumped. Forced-movement destination choice is pending implementation." % players[i].name)
            players[i].location = "home"
            players[i].deported = true
            log("Prototype fallback: bumped player returned to Home. This is not the original rule.")
            break

func pay_or_deport(amount: int, reason: String) -> void:
    var p = current_player()
    var remaining = amount
    while remaining > 0 and not p.tickets.is_empty():
        var ticket = p.tickets.pop_front()
        remaining -= TICKET_SELL_PRICE
        _pay_travel_agent(TICKET_SELL_PRICE)
        log("Sold a ticket for $100 toward %s." % reason)
    var paid = min(p.cash, remaining)
    p.cash -= paid
    remaining -= paid
    _pay_travel_agent(paid)
    if remaining > 0:
        log("%s could not cover %s; deported Home." % [p.name, reason])
        p.cash = 0
        p.tickets.clear()
        p.location = p.home if p.home != "" else "home"
        p.deported = true
        turn_state = "ready"
    else:
        log("%s paid $%d for %s." % [p.name, amount, reason])

func _pay_travel_agent(amount: int) -> void:
    # Ordinary expenses go to the Travel Agent and are not added to Jackpot.
    pass

func draw_ticket() -> void:
    if ticket_deck.is_empty():
        log("Airline Ticket deck is empty.")
        return
    var t = ticket_deck.pop_front()
    current_player().tickets.append(t)
    log("%s drew ticket #%d: %s / %s." % [current_player().name, t.id, t.a, t.b])

func buy_ticket() -> bool:
    var p = current_player()
    if turn_state != "ready" or p.cash < TICKET_BUY_PRICE or p.get("bought_ticket_this_turn", false):
        return false
    if ticket_deck.is_empty():
        log("No tickets remain.")
        return false
    p.cash -= TICKET_BUY_PRICE
    var t = ticket_deck.pop_front()
    p.tickets.append(t)
    p.bought_ticket_this_turn = true
    log("%s bought ticket #%d for $200." % [p.name, t.id])
    changed.emit()
    return true

func sell_ticket(ticket_index: int) -> bool:
    var p = current_player()
    if ticket_index < 0 or ticket_index >= p.tickets.size():
        return false
    var t = p.tickets.pop_at(ticket_index)
    ticket_deck.append(t)
    p.cash += TICKET_SELL_PRICE
    log("%s sold an Airline Ticket for $100." % p.name)
    changed.emit()
    return true

func use_air_ticket(ticket_index: int, endpoint: String) -> bool:
    var p = current_player()
    if turn_state != "ready" or ticket_index < 0 or ticket_index >= p.tickets.size():
        return false
    if not locations.has(p.location) or not locations[p.location].red_dot:
        log("Air travel is only permitted from a red-dot city.")
        return false
    var t = p.tickets[ticket_index]
    if endpoint != t.a and endpoint != t.b:
        return false
    p.tickets.remove_at(ticket_index)
    ticket_deck.append(t)
    log("Used ticket #%d to fly to %s. Destination resolution requires mapped original city data." % [t.id, endpoint])
    if locations.has(endpoint.to_lower().replace(" ","_")):
        p.location = endpoint.to_lower().replace(" ","_")
        resolve_landing(p.location)
    finish_turn()
    return true

func work() -> void:
    if turn_state != "ready":
        return
    current_player().cash += WORK_INCOME
    log("%s worked and earned $200." % current_player().name)
    finish_turn()

func claim_allowance() -> bool:
    var p = current_player()
    if p.turns_taken == 0 or p.allowance_claimed:
        return false
    p.cash += TURN_ALLOWANCE
    p.allowance_claimed = true
    log("%s claimed the $300 turn allowance." % p.name)
    changed.emit()
    return true

func finish_turn() -> void:
    if players.is_empty() or game_over:
        return
    var p = current_player()
    p.turns_taken += 1
    p.allowance_claimed = false
    p.erase("bought_ticket_this_turn")
    current_player_index = (current_player_index + 1) % players.size()
    if current_player_index == 0:
        round_number += 1
    turn_state = "ready"
    var next = current_player()
    if next.turns_taken > 0:
        next.cash += TURN_ALLOWANCE
        next.allowance_claimed = true
        log("%s received their $300 turn allowance at turn start." % next.name)
    changed.emit()

func add_memory(city: String, continent: String) -> bool:
    var p = current_player()
    for existing in p.memories:
        if existing.get("city", "") == city:
            return false
    p.memories.append({"city":city, "continent":continent})
    log("%s gained a Memory for %s." % [p.name, city])
    var count := 0
    for memory in p.memories:
        if memory.get("continent","") == continent:
            count += 1
    if count >= 2 and not has_continent_key(p, continent):
        p.keys.append({"kind":"continent","name":continent})
        log("%s earned the %s Continent KEY." % [p.name, continent])
    changed.emit()
    return true

func has_continent_key(p: Dictionary, continent: String) -> bool:
    for key in p.keys:
        if key.kind == "continent" and key.name == continent:
            return true
    return false

func award_city_key(city: String) -> bool:
    if not CITY_KEYS.has(city):
        return false
    var p = current_player()
    var key_id = "city:" + city
    for player in players:
        for key in player.keys:
            if key.kind == "city" and key.name == city:
                return false
    p.keys.append({"kind":"city","name":city})
    log("%s claimed the %s City KEY." % [p.name, city])
    _check_endgame()
    changed.emit()
    return true

func _check_endgame() -> void:
    var count := 0
    for p in players:
        count += p.keys.size()
    if count >= 16:
        endgame_active = true
        log("Endgame activated: all 16 Keys have left their original positions.")

func check_winner() -> int:
    if not endgame_active:
        return -1
    var p = current_player()
    if p.location != p.home or p.deported:
        return -1
    var best = p.keys.size()
    for i in range(players.size()):
        if i != current_player_index and players[i].keys.size() >= best:
            return -1
    winner_index = current_player_index
    game_over = true
    turn_state = "finished"
    log("%s wins by returning Home with the most Keys!" % p.name)
    changed.emit()
    return winner_index
