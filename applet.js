const Applet = imports.ui.applet;
const Mainloop = imports.mainloop;
const Settings = imports.ui.settings;
const Soup = imports.gi.Soup;

const UUID = "deepseek-balance@rnbwdsh";
const URL = "https://api.deepseek.com/user/balance";

class DeepSeekBalanceApplet extends Applet.TextApplet {
    constructor(orientation, panel_height, instance_id) {
        super(orientation, panel_height, instance_id);

        this.settings = new Settings.AppletSettings(this, UUID, instance_id);
        this.settings.bind("api-key", "apiKey", () => this._fetch());
        this.settings.bind("refresh-interval", "refreshMin", () => {});

        let cached = this.settings.getValue("balance-cache");
        this.set_applet_label(cached ? cached + " 🔵" : "—");
        if (this.apiKey) this._fetch();
    }

    _fetch() {
        if (!this.apiKey) return;

        let msg = Soup.Message.new("GET", URL);
        msg.request_headers.append("Authorization", "Bearer " + this.apiKey.trim());

        new Soup.Session().send_and_read_async(msg, 0, null, (s, r) => {
            try {
                let bytes = s.send_and_read_finish(r);
                if (msg.status_code !== 200) throw Error();

                let body = JSON.parse(new TextDecoder().decode(bytes.toArray()));
                let bal = "" + parseFloat(body.balance_infos[0].total_balance);

                this.settings.setValue("balance-cache", bal);
                this.set_applet_label(bal);
            } catch (e) {
                let c = this.settings.getValue("balance-cache");
                this.set_applet_label(c ? c + " ❌" : "ERR ❌");
            }

            Mainloop.timeout_add((this.refreshMin || 15) * 60000, () => { this._fetch(); return false; });
        });
    }

    on_applet_clicked() { this._fetch(); }
    on_applet_removed_from_panel() { this.settings.finalize(); }
}

function main(metadata, orientation, panel_height, instance_id) {
    return new DeepSeekBalanceApplet(orientation, panel_height, instance_id);
}
