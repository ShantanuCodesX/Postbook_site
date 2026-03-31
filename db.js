const { Sequelize } = require("sequelize");

const sequelize = new Sequelize("node_app", "postgres", "Poker@99", {
    host: "localhost",
    dialect: "postgres",
});

sequelize.authenticate()
    .then(() => console.log("DB Connected ✅"))
    .catch(err => console.error("Unable to connect:", err));

module.exports = sequelize;