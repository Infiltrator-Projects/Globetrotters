extends Control

const GameEngine = preload("res://scripts/game_engine.gd")
var game
var status_label: Label
var board_label: RichTextLabel
var player_panel: VBoxContainer
var action_panel: VBoxContainer
var log_label: RichTextLabel
var roll_button: Button
var work_button: Button
var buy_button: Button
var allowance_button: Button
var move_container: VBoxContainer
var current_roll := 0

func _ready() -> void:
    _build_ui()
    game = GameEngine.new()
    game.new_game(["Player 1", "Player 2"])
    game.changed.connect(_refresh)
    _refresh()

func _build_ui() -> void:
    var bg = ColorRect.new()
    bg.color = Color("#15202b")
    bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    add_child(bg)
    var margin = MarginContainer.new()
    margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    margin.add_theme_constant_override("margin_left", 22)
    margin.add_theme_constant_override("margin_right", 22)
    margin.add_theme_constant_override("margin_top", 18)
    margin.add_theme_constant_override("margin_bottom", 18)
    add_child(margin)
    var main = VBoxContainer.new()
    main.add_theme_constant_override("separation", 12)
    margin.add_child(main)

    var title = Label.new()
    title.text = "GLOBETROTTERS  |  PLAYABLE FOUNDATION"
    title.add_theme_font_size_override("font_size", 26)
    title.add_theme_color_override("font_color", Color("#f4d58d"))
    main.add_child(title)
    status_label = Label.new()
    status_label.add_theme_color_override("font_color", Color("#b8c7d9"))
    main.add_child(status_label)

    var body = HBoxContainer.new()
    body.size_flags_vertical = Control.SIZE_EXPAND_FILL
    body.add_theme_constant_override("separation", 16)
    main.add_child(body)

    var board_box = PanelContainer.new()
    board_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    board_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
    body.add_child(board_box)
    var board_col = VBoxContainer.new()
    board_box.add_child(board_col)
    var bh = Label.new()
    bh.text = "TRAVEL BOARD — ILLUSTRATIVE TEST ROUTES"
    bh.add_theme_font_size_override("font_size", 18)
    board_col.add_child(bh)
    board_label = RichTextLabel.new()
    board_label.bbcode_enabled = true
    board_label.size_flags_vertical = Control.SIZE_EXPAND_FILL
    board_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    board_col.add_child(board_label)

    var side = VBoxContainer.new()
    side.custom_minimum_size.x = 380
    side.add_theme_constant_override("separation", 10)
    body.add_child(side)
    var pb = PanelContainer.new()
    side.add_child(pb)
    player_panel = VBoxContainer.new()
    pb.add_child(player_panel)
    var ab = PanelContainer.new()
    side.add_child(ab)
    action_panel = VBoxContainer.new()
    ab.add_child(action_panel)
    var ah = Label.new()
    ah.text = "TURN ACTIONS"
    ah.add_theme_font_size_override("font_size", 18)
    action_panel.add_child(ah)

    roll_button = _add_button(action_panel, "Roll 12-sided movement die", _on_roll)
    work_button = _add_button(action_panel, "Work (+$200; end turn)", _on_work)
    buy_button = _add_button(action_panel, "Buy one Airline Ticket ($200)", _on_buy)
    allowance_button = _add_button(action_panel, "$300 allowance is automatic on later turns", _on_allowance)
    allowance_button.disabled = true
    _add_button(action_panel, "Sell first Airline Ticket (+$100)", _on_sell)
    move_container = VBoxContainer.new()
    action_panel.add_child(move_container)
    var lb = PanelContainer.new()
    lb.size_flags_vertical = Control.SIZE_EXPAND_FILL
    side.add_child(lb)
    var lc = VBoxContainer.new()
    lb.add_child(lc)
    var lh = Label.new()
    lh.text = "GAME LOG"
    lc.add_child(lh)
    log_label = RichTextLabel.new()
    log_label.bbcode_enabled = true
    log_label.size_flags_vertical = Control.SIZE_EXPAND_FILL
    lc.add_child(log_label)

func _add_button(parent: Node, caption: String, callback: Callable) -> Button:
    var b = Button.new()
    b.text = caption
    b.pressed.connect(callback)
    parent.add_child(b)
    return b

func _refresh() -> void:
    if game == null:
        return
    var p = game.current_player()
    status_label.text = "Round %d  |  %s's turn  |  %s  |  Jackpot: $%d" % [
        game.round_number, p.name, game.turn_state, game.jackpot.cash
    ]
    for child in player_panel.get_children():
        child.queue_free()
    var heading = Label.new()
    heading.text = "PLAYERS"
    heading.add_theme_font_size_override("font_size", 18)
    player_panel.add_child(heading)
    for i in range(game.players.size()):
        var pl = game.players[i]
        var marker = "▶ " if i == game.current_player_index else "   "
        var row = Label.new()
        row.text = "%s%s | $%d | %s | tickets %d | keys %d | memories %d" % [
            marker, pl.name, pl.cash, game.locations[pl.location].name,
            pl.tickets.size(), pl.keys.size(), pl.memories.size()
        ]
        row.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
        player_panel.add_child(row)

    board_label.clear()
    board_label.append_text("[b]Illustrative route fixture — not the original board[/b]\n\n")
    for id in game.location_order:
        var loc = game.locations[id]
        var occupants: Array[String] = []
        for pl in game.players:
            if pl.location == id:
                occupants.append(pl.name)
        var marker = "▶ " if p.location == id else "  "
        board_label.append_text("%s[b]%s[/b]  [color=#9fb3c8](%s; $%d)[/color]\n" % [
            marker, loc.name, loc.type, loc.cost
        ])
        var names: Array[String] = []
        for dest in loc.overland:
            names.append(game.locations[dest].name)
        board_label.append_text("    Routes: %s\n" % ", ".join(names))
        if not occupants.is_empty():
            board_label.append_text("    [color=#f4d58d]Players: %s[/color]\n" % ", ".join(occupants))
        board_label.append_text("\n")

    for child in move_container.get_children():
        child.queue_free()
    if game.turn_state == "movement_pending":
        var hint = Label.new()
        hint.text = "Choose destination (up to %d links):" % current_roll
        move_container.add_child(hint)
        for dest in game.legal_destinations(p.location, current_roll):
            var b = Button.new()
            b.text = "Travel to " + game.locations[dest].name
            b.pressed.connect(_on_destination.bind(dest))
            move_container.add_child(b)

    roll_button.disabled = game.turn_state != "ready" or game.game_over
    work_button.disabled = game.turn_state != "ready" or game.game_over
    buy_button.disabled = game.turn_state != "ready" or game.game_over or p.cash < 200
    allowance_button.disabled = true
    log_label.text = game.log_text

func _on_roll() -> void:
    var result = game.begin_overland_roll()
    if result.get("kind","") == "move":
        current_roll = int(result.steps)
    else:
        current_roll = 0
    _refresh()

func _on_destination(id: String) -> void:
    game.move_to(id)
    current_roll = 0
    _refresh()

func _on_work() -> void:
    game.work()
    _refresh()

func _on_buy() -> void:
    game.buy_ticket()
    _refresh()

func _on_allowance() -> void:
    game.claim_allowance()
    _refresh()

func _on_sell() -> void:
    game.sell_ticket(0)
    _refresh()
