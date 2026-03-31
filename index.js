const express = require("express");
const session = require("express-session");
const bcrypt = require("bcrypt");
const methodOverride = require('method-override');



const sequelize = require("./db");
const User = require("./models/User");
const Post = require("./models/Post");
const Comment = require("./models/Comment");



const app = express();

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));

app.use(express.static('public'));

app.use(methodOverride('_method'));

// session
app.use(session({
    secret: "secret",
    resave: false,
    saveUninitialized: false
}));

// session global
app.use((req, res, next) => {
    res.locals.session = req.session;
    next();
});

// auth middleware
function isAuthenticated(req, res, next) {
    if (req.session.userId) return next();
    res.redirect("/login");
}

// DB sync
sequelize.sync({ alter: true }); // automatically table ko update karega

// ================= AUTH =================
app.get("/login", (req, res) => res.render("login"));

app.post("/login", async (req, res) => {
    const user = await User.findOne({ where: { username: req.body.username } });

    if (!user) return res.send("User not found");

    const match = await bcrypt.compare(req.body.password, user.password);
    if (!match) return res.send("Wrong password");

    req.session.userId = user.id;
    req.session.username = user.username;

    res.redirect("/posts");
});

app.get("/signup", (req, res) => res.render("signup"));

app.post("/signup", async (req, res) => {
    try {
        const hash = await bcrypt.hash(req.body.password, 10);

        await User.create({
            username: req.body.username,
            password: hash,
            fullName: req.body.fullName,
            dob: req.body.dob,
            mobile: req.body.mobile,
            address: req.body.address
        });

        res.redirect("/login");
    } catch (err) {
        console.error(err);
        res.send("Error creating user. Maybe username already exists.");
    }
});


app.post("/logout", (req, res) => {
    req.session.destroy();
    res.redirect("/login");
});

app.get("/profile/edit", isAuthenticated, async (req, res) => {
    const user = await User.findByPk(req.session.userId);
    res.render("editProfile", { user });
});

app.post("/profile/edit", isAuthenticated, async (req, res) => {
    const user = await User.findByPk(req.session.userId);

    user.fullName = req.body.fullName || "Unknown";
    user.bio = req.body.bio || null;
    user.website = req.body.website || null;
    user.address = req.body.address || null;
    user.dob = req.body.dob || null;

    await user.save();

    // update session username in case fullName affects it
    req.session.username = user.username;

    res.redirect("/profile");
});

// ================= POSTS =================
const moment = require("moment");
app.get("/posts", async (req, res) => {
    const posts = await Post.findAll({ 
        include: [
            User, // post ka author
            { model: Comment, include: [User] } // comment + comment ka author
        ],
        order: [["createdAt", "DESC"]] //Important
    });
    res.render("posts", { posts, moment });
});

app.get("/posts/new", isAuthenticated, async (req, res) => {
    res.render("new");
});


app.post("/posts", isAuthenticated, async (req, res) => {
    await Post.create({
        title: req.body.title,
        content: req.body.content,
        UserId: req.session.userId
    });
    res.redirect("/posts");
});

app.get("/posts/:id/edit", isAuthenticated, async (req, res) => {
    const post = await Post.findByPk(req.params.id);
    
    // Only owner can edit
    if(post.UserId !== req.session.userId) return res.send("Not allowed");

    res.render("edit", { post });
});

app.post("/posts/:id/edit", isAuthenticated, async (req, res) => {
    try {
        const post = await Post.findByPk(req.params.id);

        if (!post) return res.status(404).send("Post not found");

        // Only owner can edit
        if (post.UserId !== req.session.userId) return res.send("Not allowed");

        post.title = req.body.title;
        post.content = req.body.content;
        await post.save();

        res.redirect("/posts");
    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
});


// ================= COMMENTS =================
app.post("/posts/:id/comment", isAuthenticated, async (req, res) => {
    await Comment.create({
        text: req.body.text,
        PostId: req.params.id,
        UserId: req.session.userId
    });
    res.redirect("/posts");
});

app.post("/posts/:id/like", async (req, res) => {
    const post = await Post.findByPk(req.params.id);
    post.likes++;
    await post.save();
    res.redirect("/posts");
});

app.post("/posts/:id/share", isAuthenticated, async (req, res) => {
    const originalPost = await Post.findByPk(req.params.id);

    if (!originalPost) return res.status(404).send("Post not found");

    //Create a new post as a shared copy
    await Post.create({
        title: originalPost.title,
        content: originalPost.content,
        UserId: req.session.userId
    });

    //Upadate original post share count
    originalPost.shares++;
    await originalPost.save();

    res.redirect("/posts"); //Simple refresh page
});

app.post("/posts/:id/share-count", async (req, res) => {
    const post = await Post.findByPk(req.params.id);
    post.shares++;
    await post.save();
    res.sendStatus(200);
});

// ================= PROFILE =================
app.get("/profile", isAuthenticated, async (req, res) => {
    const user = await User.findByPk(req.session.userId); //poora user object
    const posts = await Post.findAll({
        where: { UserId: req.session.userId },
        order: [['createdAt', 'DESC']] //latest posts upar
    });

    res.render("profile", {
        user,
        posts,
        moment: moment
    });
});



// ================= SERVER =================
app.listen(3000, () => {
    console.log("Server running 🚀");
});