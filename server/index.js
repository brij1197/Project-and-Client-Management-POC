require("dotenv").config();
const connectDB = require("./config/db");
const colors = require("colors");
const cors = require("cors");
const express = require("express");
const schema = require("./schema/schema");
const { maxFieldsRule } = require("./schema/limits");
const { createHandler } = require("graphql-http/lib/use/express");
const { ruruHTML } = require("ruru/server");

const app = express();

app.use(cors());

connectDB();

app.all(
  "/graphql",
  createHandler({
    schema,
    // Keep GraphQL's standard rules and add the field-count limit.
    validationRules: (_req, _args, specifiedRules) => [...specifiedRules, maxFieldsRule],
    graphiql: process.env.NODE_ENV === "development",
  })
);

app.get("/", (_req, res) => {
  res.type("html");
  res.end(ruruHTML({ endpoint: "/graphql" }));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, "0.0.0.0" , console.log(`Server running on ${PORT}`));
