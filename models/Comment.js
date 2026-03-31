const { DataTypes } = require("sequelize");
const sequelize = require("../db");
const Post = require("./Post");
const User = require("./User");
const { text } = require("express");

const Comment = sequelize.define("Comment", {
    text: DataTypes.TEXT
});

Comment.belongsTo(Post);
Post.hasMany(Comment);

Comment.belongsTo(User);
User.hasMany(Comment);

module.exports = Comment;