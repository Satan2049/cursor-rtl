const esbuild = require('esbuild');

const watch = process.argv.includes('--watch');

const buildOptions = {
    entryPoints: ['src/extension.ts'],
    bundle: true,
    outfile: 'dist/extension.js',
    external: ['vscode'],
    format: 'cjs',
    platform: 'node',
    target: 'node18',
    sourcemap: true,
    minify: false,
};

const uninstallBuildOptions = {
    entryPoints: ['src/uninstall.ts'],
    bundle: true,
    outfile: 'dist/uninstall.js',
    format: 'cjs',
    platform: 'node',
    target: 'node18',
    sourcemap: false,
    minify: false,
};

const directionBuildOptions = {
    entryPoints: ['src/direction.ts'],
    outfile: 'resources/direction.js',
    format: 'iife',
    globalName: '__cursorRtlDirection',
    platform: 'browser',
    target: 'es2019',
    bundle: true,
    sourcemap: false,
    minify: false,
};

async function main() {
    if (watch) {
        const [extensionCtx, directionCtx] = await Promise.all([
            esbuild.context(buildOptions),
            esbuild.context(directionBuildOptions),
        ]);
        await Promise.all([extensionCtx.watch(), directionCtx.watch()]);
        console.log('Watching for changes...');
        return;
    }

    await esbuild.build(buildOptions);
    await esbuild.build(uninstallBuildOptions);
    await esbuild.build(directionBuildOptions);
    console.log('Build complete.');
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
