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
    }

    _fetch() {
        if (!this.apiKey) return;

        let msg = Soup.Message.new("GET", URL);
        msg.request_headers.append("Authorization", "Bearer " + this.apiKey.trim());

        new Soup.Session().send_and_read_async(msg, 0, null, (s, r) => {
            try {
                let bytes = s.send_and_read_finish(r);
                if (msg.status_code === 200) {
                    let body = new TextDecoder().decode(bytes.toArray());
                    let bal = parseFloat(JSON.parse(body).balance_infos[0].total_balance);
                    this.set_applet_label(bal.toFixed(2));
                    this.set_applet_tooltip("DeepSeek: $" + bal.toFixed(2));
                }
            } catch (e) {}

            Mainloop.timeout_add((this.refreshMin || 15) * 60000,
                () => { this._fetch(); return false; });
        });
    }

    on_applet_clicked() { this._fetch(); }

    on_applet_removed_from_panel() { this.settings.finalize(); }
}

function main(metadata, orientation, panel_height, instance_id) {
    return new DeepSeekBalanceApplet(orientation, panel_height, instance_id);
}
