const { compileFunc } = require('@ton-community/func-js');
const fs = require('fs');
const path = require('path');

async function main() {
    // Read both source files
    const leefsCoinSource = fs.readFileSync(
        path.resolve(__dirname, '../contracts/leefs/LeefsCoin.fc'),
        'utf8'
    );
    const stdlibSource = fs.readFileSync(
        path.resolve(__dirname, '../contracts/leefs/stdlib.fc'),
        'utf8'
    );

    const result = await compileFunc({
        sources: {
            'LeefsCoin.fc': leefsCoinSource,
            'stdlib.fc': stdlibSource,
        },
        targets: ['LeefsCoin.fc'],
    });

    if (result.status === 'error') {
        console.error('Error compiling LeefsCoin contract:', result.message);
        process.exit(1);
    }

    // Save the compiled contract
    const artifactsDir = path.resolve(__dirname, '../build');
    if (!fs.existsSync(artifactsDir)) {
        fs.mkdirSync(artifactsDir, { recursive: true });
    }

    fs.writeFileSync(
        path.resolve(artifactsDir, 'LeefsCoin.compiled.json'),
        JSON.stringify({
            code: result.codeBoc
        })
    );

    console.log('Successfully compiled LeefsCoin contract');
}

main().catch(console.error);

export {}; 