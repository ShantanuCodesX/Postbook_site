const { DataTypes, Sequelize } = require("sequelize");
const sequelize = require("../db");
const User = require("./User");
const { toDefaultValue } = require("sequelize/lib/utils");

const Post = sequelize.define("Post", {
    title: {type: DataTypes.STRING, allowNull: false },
    content: {type: DataTypes.TEXT, allowNull: false },
    likes: { type: DataTypes.INTEGER, DefaultValue: 0 },
    shares: {type: Sequelize.INTEGER, defaultValue: 0}
});

Post.belongsTo(User);
User.hasMany(Post);

module.exports = Post;