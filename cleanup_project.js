const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = fs.realpathSync(__dirname);
const retired = {
    "CHANGES_2.1.md": "49487ff722cf39df94170a2c4e817f6ad50be56dd3a4c1321399e3c2698f80cd",
    "QUALITY_UPDATE.md": "61c44ad7c8ad8b3ed8205de13ca4188b188cfb823097440843cc0a7af3f01968",
    "Database/Table_Create/08_donor_responses.sql": "f903f481f66c6851839b7858332ba82fe98be256b3888171503686a0ed401e9f",
    "Modules/Emergency_Response/Backend/routes.js": "c77961d6ac46720d3fc68dba51379062eb67ba1981f8565fa1544845b79b1490",
    "Modules/Emergency_Response/Frontend/panel.js": "6e008b47dbb86088ceafda4fb316d937542d4536c52f4b66a31ff1ebac5ffe39",
    "Modules/Emergency_Response/SQL/queries.sql": "fda2879bedc060af07e5dec78843964b6eaeae3d20c61ac784a095df46cbb5cb",
    "Modules/Emergency_Response/README.md": "9322aab0e9b026c8408b65b38b7d0f519b747b2c9f03dc4f5cff9578a9597b8f"
};
const apply = process.argv.includes('--apply');
const archive = path.join(root, 'Local_Backups', 'retired_source_' + Date.now());
let moved = 0, skipped = 0;

function insideRoot(file) {
    const relative = path.relative(root, fs.realpathSync(file));
    return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}
function hash(file) {
    return crypto.createHash('sha256').update(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')).digest('hex');
}
if (!fs.existsSync(path.join(root, 'Backend', 'server.js')) ||
    !fs.existsSync(path.join(root, 'Database', 'migrate.js'))) {
    throw Error('Run this script inside the existing BloodLink project.');
}
for (const [name, expected] of Object.entries(retired)) {
    const source = path.join(root, name);
    if (!fs.existsSync(source)) {
        console.log('Already absent:', name);
        continue;
    }
    if (!insideRoot(source) || !fs.lstatSync(source).isFile() || hash(source) !== expected) {
        console.log('SKIP (custom or unexpected file):', name);
        skipped++;
        continue;
    }
    if (apply) {
        const dest = path.join(archive, name);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        if (!insideRoot(path.dirname(dest))) throw Error('Unsafe backup location');
        if (fs.existsSync(dest)) throw Error('Backup destination already exists');
        fs.renameSync(source, dest);
        console.log('Archived:', name);
    } else {
        console.log('Would archive:', name);
    }
    moved++;
}
if (apply) {
    for (const name of ['Backend', 'Frontend', 'SQL', '']) {
        const dir = path.join(root, 'Modules', 'Emergency_Response', name);
        if (fs.existsSync(dir) && insideRoot(dir) && !fs.lstatSync(dir).isSymbolicLink() && fs.readdirSync(dir).length === 0) {
            fs.rmdirSync(dir);
        }
    }
}
console.log(`${apply ? 'Archived' : 'Eligible for archive'}: ${moved}; skipped: ${skipped}`);
if (apply && moved) console.log('Restore copies are in:', archive);
console.log('No database connection or npm installation was used.');
if (skipped) process.exitCode = 1;
