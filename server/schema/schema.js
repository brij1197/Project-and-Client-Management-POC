const Project = require("../models/Project.js");
const Client = require("../models/Client.js");

const {
  GraphQLObjectType,
  GraphQLID,
  GraphQLString,
  GraphQLSchema,
  GraphQLList,
  GraphQLNonNull,
  GraphQLEnumType,
  GraphQLError,
} = require("graphql");

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[0-9+()\-.\s]{5,25}$/;

function badInput(message) {
  return new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
}

function requireId(value, field = "id") {
  if (typeof value !== "string" || !OBJECT_ID.test(value)) {
    throw badInput(`Invalid ${field}`);
  }
  return value;
}

function requireText(value, field, max) {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length === 0 || text.length > max) {
    throw badInput(`${field} must be 1 to ${max} characters`);
  }
  return text;
}

function optionalText(value, field, max) {
  return value === undefined || value === null ? undefined : requireText(value, field, max);
}

function requireMatch(value, field, pattern, max) {
  const text = requireText(value, field, max);
  if (!pattern.test(text)) {
    throw badInput(`Invalid ${field}`);
  }
  return text;
}

const ProjectType = new GraphQLObjectType({
  name: "Project",
  fields: () => ({
    id: { type: GraphQLID },
    name: { type: GraphQLString },
    description: { type: GraphQLString },
    status: { type: GraphQLString },
    client: {
      type: ClientType,
      resolve(parent) {
        return Client.findById(parent.clientId);
      },
    },
  }),
});

const ClientType = new GraphQLObjectType({
  name: "Client",
  fields: () => ({
    id: { type: GraphQLID },
    name: { type: GraphQLString },
    email: { type: GraphQLString },
    phone: { type: GraphQLString },
  }),
});

const statusValues = {
  new: { value: "Pending" },
  progress: { value: "In Progress" },
  completed: { value: "Completed" },
};

const ProjectStatusType = new GraphQLEnumType({
  name: "ProjectStatus",
  values: statusValues,
});

const ProjectUpdateStatusType = new GraphQLEnumType({
  name: "ProjectUpdateStatus",
  values: statusValues,
});

const RootQuery = new GraphQLObjectType({
  name: "RootQueryType",
  fields: {
    projects: {
      type: new GraphQLList(ProjectType),
      resolve() {
        return Project.find();
      },
    },
    project: {
      type: ProjectType,
      args: { id: { type: GraphQLID } },
      resolve(parent, args) {
        return Project.findById(requireId(args.id));
      },
    },
    clients: {
      type: new GraphQLList(ClientType),
      resolve() {
        return Client.find();
      },
    },
    client: {
      type: ClientType,
      args: { id: { type: GraphQLID } },
      resolve(parent, args) {
        return Client.findById(requireId(args.id));
      },
    },
  },
});

const mutation = new GraphQLObjectType({
  name: "Mutation",
  fields: {
    addClient: {
      type: ClientType,
      args: {
        name: { type: new GraphQLNonNull(GraphQLString) },
        email: { type: new GraphQLNonNull(GraphQLString) },
        phone: { type: new GraphQLNonNull(GraphQLString) },
      },
      resolve(parent, args) {
        const client = new Client({
          name: requireText(args.name, "name", 100),
          email: requireMatch(args.email, "email", EMAIL, 254),
          phone: requireMatch(args.phone, "phone", PHONE, 25),
        });
        return client.save();
      },
    },
    deleteClient: {
      type: ClientType,
      args: {
        id: { type: new GraphQLNonNull(GraphQLID) },
      },
      async resolve(parent, args) {
        const id = requireId(args.id);
        await Project.deleteMany({ clientId: id });
        return Client.findByIdAndDelete(id);
      },
    },
    addProject: {
      type: ProjectType,
      args: {
        name: { type: new GraphQLNonNull(GraphQLString) },
        description: { type: new GraphQLNonNull(GraphQLString) },
        status: {
          type: ProjectStatusType,
          defaultValue: "Pending",
        },
        clientId: { type: new GraphQLNonNull(GraphQLID) },
      },
      async resolve(parent, args) {
        const clientId = requireId(args.clientId, "clientId");
        if (!(await Client.exists({ _id: clientId }))) {
          throw badInput("Client not found");
        }
        const project = new Project({
          name: requireText(args.name, "name", 100),
          description: requireText(args.description, "description", 2000),
          status: args.status,
          clientId,
        });
        return project.save();
      },
    },
    deleteProject: {
      type: ProjectType,
      args: {
        id: { type: new GraphQLNonNull(GraphQLID) },
      },
      resolve(parent, args) {
        return Project.findByIdAndDelete(requireId(args.id));
      },
    },
    updateProject: {
      type: ProjectType,
      args: {
        id: { type: new GraphQLNonNull(GraphQLID) },
        name: { type: GraphQLString },
        description: { type: GraphQLString },
        status: { type: ProjectUpdateStatusType },
      },
      resolve(parent, args) {
        const id = requireId(args.id);
        // Only update the fields that were actually sent.
        const update = {};
        const name = optionalText(args.name, "name", 100);
        const description = optionalText(args.description, "description", 2000);
        if (name !== undefined) update.name = name;
        if (description !== undefined) update.description = description;
        if (args.status !== undefined && args.status !== null) update.status = args.status;

        return Project.findByIdAndUpdate(
          id,
          { $set: update },
          { returnDocument: "after", runValidators: true }
        );
      },
    },
  },
});

module.exports = new GraphQLSchema({
  query: RootQuery,
  mutation,
});
