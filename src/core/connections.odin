package browser_core

import "core:encoding/json"
import "core:fmt"
import "core:slice"
import "core:strings"
import model "../model"
import portable "../portable"
import research "../research"
import layout "../layout"

Lead_End :: struct {
	kind, id, revision, title: string,
	source_hash: string `json:"sourceHash"`,
	start, end: i64,
	quote: string,
}
Lead :: struct { a, b: Lead_End, reason: string, score: int }
lead_end_object :: proc(endpoint: Lead_End) -> json.Object {
	value := obj(); value["kind"], value["id"], value["revision"], value["title"], value["sourceHash"] = endpoint.kind, endpoint.id, endpoint.revision, endpoint.title, endpoint.source_hash
	value["start"], value["end"], value["quote"] = f64(endpoint.start), f64(endpoint.end), endpoint.quote
	return value
}
lead_object :: proc(lead: Lead) -> json.Object {
	value := obj(); value["a"], value["b"], value["reason"] = lead_end_object(lead.a), lead_end_object(lead.b), lead.reason
	return value
}
passage :: proc(source: Source, words: []string) -> Lead_End {
	// Compare whole terms in the exact displayed window, not substrings or titles.
	start := 0; best_score := -1; best: Lead_End
	for line in strings.split(source.text, "\n") {
		if len(strings.trim_space(line)) > 0 {
			quote := research.prefix_units(line, 600); terms := hint_terms(quote); score := 0
			for word in words { for term in terms { if word == term { score += 1; break } } }
			if score > best_score {
				units, _ := model.utf16_length(source.text[:start]); length, _ := model.utf16_length(quote)
				best = {kind = "source", id = source.hash, revision = source.hash, title = source.title, source_hash = source.hash, start = units, end = units+length, quote = quote}
				best_score = score
			}
		}
		start += len(line)+1
	}
	return best
}
endpoint :: proc(state: ^State, loaded: View, kind, id: string, words: []string = nil) -> (Lead_End, string) {
	if kind == "source" {
		source, error := source(state, id)
		if error != "" { return {}, error }
		return passage(source, words), ""
	}
	page, found := find_page(loaded, id)
	if !found || len(page.node.citations) == 0 { return {}, "This page has no exact primary passage available for a new lead" }
	citation := page.node.citations[0]
	return {kind = "page", id = id, revision = page.node.hash, title = page.node.title, source_hash = citation.source_hash,
		start = citation.start.(i64), end = citation.end.(i64), quote = citation.quote}, ""
}
lead_records :: proc(state: ^State) -> (json.Array, string) {
	raw, found := state.files["connection-leads.json"]
	if !found { return make(json.Array), "" }
	root, error := object(raw)
	items, ok := portable.array(root, "leads", 1000)
	if error != "" || !ok || len(raw) > 4<<20 || number(root["formatVersion"]) != 1 { return nil, "Saved leads are malformed; preserve the backup" }
	if shape_error := portable.review_keys(root, "formatVersion|leads", "lead collection"); shape_error != "" { return nil, shape_error }
	ids := make(map[string]bool)
	for value in items {
		lead, object_ok := value.(json.Object)
		id := text(lead["id"])
		if !object_ok || !portable.uuid(id) || ids[id] { return nil, "Saved lead identities are invalid" }
		if shape_error := portable.review_keys(lead, "id|createdAt|status|a|b|note", "saved lead"); shape_error != "" { return nil, shape_error }
		if text(lead["status"]) != "tentative" || !portable.iso_timestamp(text(lead["createdAt"])) { return nil, "Saved lead status or time is invalid" }
		if note, note_ok := lead["note"].(string); !note_ok || len(note) > 8000 { return nil, "Saved lead note is invalid" }
		ids[id] = true
		for key in ([]string{"a", "b"}) {
			end, end_ok := lead[key].(json.Object)
			if !end_ok || (text(end["kind"]) != "source" && text(end["kind"]) != "page") || !model.valid_digest(text(end["revision"])) { return nil, "A saved lead endpoint is invalid" }
			if shape_error := portable.review_keys(end, "kind|id|revision|title|sourceHash|start|end|quote", "lead endpoint"); shape_error != "" { return nil, shape_error }
			if _, title_ok := portable.field(end, "title", 500); !title_ok { return nil, "A saved lead title is invalid" }
			if text(end["kind"]) == "source" && (text(end["id"]) != text(end["sourceHash"]) || text(end["revision"]) != text(end["id"])) || text(end["kind"]) == "page" && !portable.uuid(text(end["id"])) { return nil, "A saved lead identity is invalid" }
			source, source_error := source(state, text(end["sourceHash"]))
			quote, quote_ok := portable.utf16_slice(source.text, number(end["start"]), number(end["end"]))
			if source_error != "" || !quote_ok || quote != text(end["quote"]) { return nil, "A saved lead's immutable passage failed verification" }
		}
	}
	return items, ""
}
pair_key :: proc(a_kind, a, b_kind, b: string) -> string {
	left, right := item_key(a_kind, a), item_key(b_kind, b)
	return join(min(left, right), "|", max(left, right))
}
suggestions :: proc(state: ^State, loaded: View, command: json.Object) -> json.Object {
	kind, id := text(command["kind"]), text(command["itemId"])
	base, base_error := endpoint(state, loaded, kind, id)
	if base_error != "" { return success(make(json.Array)) }
	meaningful := hint_terms(base.quote)
	leads, leads_error := lead_records(state)
	if leads_error != "" { return failure(leads_error) }
	kept := make(map[string]bool)
	if kind == "page" { return success(wiki_suggestions(state, loaded, leads, id, 3)) }
	for value in leads {
		lead := value.(json.Object); a, b := lead["a"].(json.Object), lead["b"].(json.Object)
		kept[pair_key(text(a["kind"]), text(a["id"]), text(b["kind"]), text(b["id"]))] = true
	}
	candidates := make([dynamic]Lead)
	for candidate in loaded.sources {
		if candidate.hash == base.source_hash || kept[pair_key(kind, id, "source", candidate.hash)] { continue }
		terms := make(map[string]bool); for term in hint_terms(candidate.text) { terms[term] = true }
		shared := make([dynamic]string)
		for word in meaningful { if terms[word] { append(&shared, word) } }
		if len(shared) == 0 { continue }
		to := passage(candidate, shared[:])
		from, _ := endpoint(state, loaded, kind, id, shared[:])
		proof := make(map[string]bool); for term in hint_terms(from.quote) { proof[term] = true }
		shown := make([dynamic]string); for term in hint_terms(to.quote) { if proof[term] { append(&shown, term) } }
		if len(shown) == 0 { continue }
		append(&candidates, Lead{from, to, fmt.aprintf("Shared words: %s. Compare the passages to decide whether there is a useful connection.", strings.join(shown[:min(5, len(shown))], ", ")), len(shown)})
	}
	slice.sort_by(candidates[:], proc(a, b: Lead) -> bool { return a.score > b.score || a.score == b.score && a.b.id < b.b.id })
	result := make(json.Array)
	for lead in candidates[:min(3, len(candidates))] { append(&result, lead_object(lead)) }
	return success(result)
}
keep_lead :: proc(state: ^State, loaded: View, command: json.Object) -> json.Object {
	items, error := lead_records(state)
	if error != "" { return failure(error) }
	a, a_ok := command["a"].(json.Object); b, b_ok := command["b"].(json.Object)
	if !a_ok || !b_ok { return failure("Choose both sides of the connection") }
	for end in ([]json.Object{a, b}) {
		if text(end["kind"]) != "source" && text(end["kind"]) != "page" { return failure("Choose an ordinary source or Wiki page") }
		current, endpoint_error := endpoint(state, loaded, text(end["kind"]), text(end["id"]))
		if endpoint_error != "" || current.revision != text(end["revision"]) { return failure("This item changed; compare its current passages before keeping the lead") }
		source, source_error := source(state, text(end["sourceHash"]))
		quote, quote_ok := portable.utf16_slice(source.text, number(end["start"]), number(end["end"]))
		if source_error != "" || !quote_ok || quote != text(end["quote"]) || text(end["title"]) != current.title { return failure("The connection passage does not match its immutable source") }
		if current.kind == "source" && current.source_hash != source.hash { return failure("The source identity changed") }
		if current.kind == "page" {
			page, _ := find_page(loaded, current.id); matched := false
			for citation in page.node.citations { if citation.source_hash == source.hash && citation.quote == quote && citation.start.(i64) == number(end["start"]) && citation.end.(i64) == number(end["end"]) { matched = true } }
			if !matched { return failure("The cited page does not contain this primary passage") }
		}
	}
	if text(a["sourceHash"]) == text(b["sourceHash"]) { return failure("Choose independent sources for a connection lead") }
	for value in items {
		known := value.(json.Object); left, right := known["a"].(json.Object), known["b"].(json.Object)
		if pair_key(text(a["kind"]), text(a["id"]), text(b["kind"]), text(b["id"])) == pair_key(text(left["kind"]), text(left["id"]), text(right["kind"]), text(right["id"])) { return success(known) }
	}
	if len(items) >= 1000 { return failure("This library already has 1000 kept leads") }
	lead := obj(); lead["id"], lead["createdAt"], lead["status"], lead["a"], lead["b"] = command["id"], command["now"], "tentative", a, b
	lead["note"] = ""
	if note, exists := command["note"]; exists { value, note_error := portable.review_draft_body(note); if note_error != "" || len(value) > 8000 { return failure("The lead note is too long") }; lead["note"] = value }
	append(&items, lead)
	root := obj(); root["formatVersion"], root["leads"] = f64(1), items
	writes := make(json.Array); write(state, &writes, "connection-leads.json", join(encode(root), "\n"))
	return plan(state, command, writes, lead)
}
remove_lead :: proc(state: ^State, command: json.Object) -> json.Object {
	items, error := lead_records(state)
	if error != "" { return failure(error) }
	remaining := make(json.Array)
	for value in items { if text(value.(json.Object)["id"]) != text(command["leadId"]) { append(&remaining, value) } }
	root := obj(); root["formatVersion"], root["leads"] = f64(1), remaining
	writes := make(json.Array); write(state, &writes, "connection-leads.json", join(encode(root), "\n"))
	return plan(state, command, writes, true)
}
connections :: proc(state: ^State, loaded: View) -> json.Object {
	leads, error := lead_records(state)
	if error != "" { return failure(error) }
	for value, index in leads {
		lead := value.(json.Object); stale := false
		for key in ([]string{"a", "b"}) {
			end := lead[key].(json.Object)
			if text(end["kind"]) == "page" { page, found := find_page(loaded, text(end["id"])); stale = stale || !found || page.node.hash != text(end["revision"]) }
		}
		lead["stale"] = stale
		leads[index] = lead
	}
	nodes := make(json.Array); edges := make(json.Array)
	positions: layout.State
	if !layout.reset(&positions, len(loaded.pages)) { return failure("The map exceeds its bounds") }
	for page, index in loaded.pages {
		for link in page.links {
			for target, other in loaded.pages {
				if link != target.node.title { continue }
				if !layout.add_edge(&positions, index, other) { return failure("The map exceeds its relationship bound") }
				relations, _ := portable.array(page.fields, "relationships", 50, true)
				typed := false
				for value in relations {
					relation := value.(json.Object)
					if text(relation["target"]) != target.node.title { continue }
					typed = true; hashes, _ := portable.array(relation, "pageHashes", 4)
					current := false; for hash in hashes { if text(hash) == target.node.hash { current = true } }
					if confirmed := text(relation["confirmedBodyHash"]); confirmed != "" && confirmed != portable.digest(page.node.body) { current = false }
					edge := obj(); edge["from"], edge["to"], edge["type"], edge["explanation"], edge["stale"] = page.node.id, target.node.id, relation["type"], relation["explanation"], !current
					append(&edges, edge)
				}
				if !typed { edge := obj(); edge["from"], edge["to"], edge["type"], edge["stale"] = page.node.id, target.node.id, "wiki_link", false; append(&edges, edge) }
			}
		}
	}
	for _ in 0..<layout.MAX_TICKS { if !positions.active { break }; layout.step(&positions) }
	for page, index in loaded.pages { node := obj(); node["id"], node["title"], node["x"], node["y"] = page.node.id, page.node.title, positions.positions[index].x, positions.positions[index].y; append(&nodes, node) }
	result := obj(); result["leads"], result["nodes"], result["edges"] = leads, nodes, edges
	result["suggestions"] = wiki_suggestions(state, loaded, leads)
	return success(result)
}
