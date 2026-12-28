module.exports = {
  name: `qiita-trend-runtime`,
  factory: (require) => {
    const fs = require(`fs`);
    const path = require(`path`);
    const { npath } = require(`@yarnpkg/fslib`);

    const assertNodeVersion = (project) => {
      if (project.topLevelWorkspace?.manifest.name !== `qiita-trend`) {
        return;
      }

      const projectRoot = npath.fromPortablePath(project.cwd);
      const requiredVersion = fs.readFileSync(path.join(projectRoot, `.nvmrc`), `utf8`).trim();
      const actualVersion = process.versions.node.split(`.`).slice(0, 2).join(`.`);

      if (actualVersion !== requiredVersion) {
        throw new Error(
          `This project requires Node.js ${requiredVersion}.x, but ${process.version} is running. Select the required version from .nvmrc and retry.`,
        );
      }
    };

    return {
      hooks: {
        validateProject: assertNodeVersion,
        setupScriptEnvironment: assertNodeVersion,
      },
    };
  },
};
