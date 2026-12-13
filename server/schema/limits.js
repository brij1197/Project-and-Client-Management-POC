const { GraphQLError } = require("graphql");

// Upper bound on selected fields per request, to stop alias-amplification
// queries (the same expensive field requested hundreds of times).
const MAX_FIELDS = Number(process.env.GRAPHQL_MAX_FIELDS) || 200;

function maxFieldsRule(context) {
  let fields = 0;
  return {
    Field() {
      fields += 1;
      if (fields === MAX_FIELDS + 1) {
        context.reportError(
          new GraphQLError(`Query selects more than ${MAX_FIELDS} fields`)
        );
      }
    },
  };
}

module.exports = { maxFieldsRule, MAX_FIELDS };
