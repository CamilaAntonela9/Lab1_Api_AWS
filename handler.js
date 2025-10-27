const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  ScanCommand,
} = require("@aws-sdk/lib-dynamodb");

const express = require("express");
const serverless = require("serverless-http");

const app = express();

//...............................................
// {
//   "itemId": "33",
//   "name": "Computer 33.1",
//   "price": 1200,
//   "description": "ABDC",
//   "userId": "usuario123"
// }
//...............................................

// Environment variables
const ITEMS_TABLE = process.env.ITEMS_TABLE;
const USERS_TABLE = process.env.USERS_TABLE;

const client = new DynamoDBClient();
const docClient = DynamoDBDocumentClient.from(client);

app.use(express.json());

// GET ITEMS ...................................Listar
app.get("/items", async (req, res) => {
  try {
    const command = new ScanCommand({ TableName: ITEMS_TABLE });
    const { Items } = await docClient.send(command);
    res.status(200).json(Items);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch items" });
  }
});

// FIND FOR ID ...................................Buscar
app.get("/items/:itemId", async (req, res) => {
  const params = {
    TableName: ITEMS_TABLE,
    Key: { itemId: req.params.itemId },
  };
  try {
    const command = new GetCommand(params);
    const { Item } = await docClient.send(command);
    if (Item) {
      const { itemId, name, price, description, userId } = Item;
      res.json({ itemId, name, price, description, userId });
    } else {
      res.status(404).json({ error: "Item not found" });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to get item" });
  }
});

// CREATE ITEM ...............................................Crear
app.post("/items", async (req, res) => {
  const { itemId, name, price, description, userId } = req.body;

  if (typeof itemId !== "string")
    return res.status(400).json({ error: '"itemId" must be a string' });
  if (typeof name !== "string")
    return res.status(400).json({ error: '"name" must be a string' });
  if (typeof price !== "number")
    return res.status(400).json({ error: '"price" must be a number' });
  if (typeof description !== "string")
    return res.status(400).json({ error: '"description" must be a string' });
  if (typeof userId !== "string")
    return res.status(400).json({ error: '"userId" must be a string' });

  // No user existence check — item can be created freely
  const params = {
    TableName: ITEMS_TABLE,
    Item: { itemId, name, price, description, userId },
  };

  try {
    const command = new PutCommand(params);
    await docClient.send(command);
    res.status(201).json({ message: "Item created successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to create item" });
  }
});
// UPDATE ITEM ...............................................Actualizar
app.put("/items/:itemId", async (req, res) => {
  const { name, price, description } = req.body;

  const params = {
    TableName: ITEMS_TABLE,
    Key: { itemId: req.params.itemId },
    UpdateExpression:
      "set #name = :name, #price = :price, #description = :description",
    ExpressionAttributeNames: {
      "#name": "name",
      "#price": "price",
      "#description": "description",
    },
    ExpressionAttributeValues: {
      ":name": name,
      ":price": price,
      ":description": description,
    },
    ReturnValues: "ALL_NEW",
  };

  try {
    const command = new UpdateCommand(params);
    const result = await docClient.send(command);
    res.json({ message: "Item updated", item: result.Attributes });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update item" });
  }
});

// DELETE ITEM ...............................................Eliminar
app.delete("/items/:itemId", async (req, res) => {
  const params = {
    TableName: ITEMS_TABLE,
    Key: { itemId: req.params.itemId },
  };

  try {
    const command = new DeleteCommand(params);
    await docClient.send(command);
    res.json({ message: "Item deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to delete item" });
  }
});

// ------------------------- USERS -----------------------------
// CREATE USER ...............................................Crear
app.post("/users", async (req, res) => {
  const { userId, name, email } = req.body;

  if (typeof userId !== "string")
    return res.status(400).json({ error: '"userId" must be a string' });
  if (typeof name !== "string")
    return res.status(400).json({ error: '"name" must be a string' });
  if (typeof email !== "string")
    return res.status(400).json({ error: '"email" must be a string' });

  const params = {
    TableName: USERS_TABLE,
    Item: { userId, name, email },
  };

  try {
    const command = new PutCommand(params);
    await docClient.send(command);
    res.status(201).json({ userId, name, email });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to create user" });
  }
});

// FIND USER BY ID ...................................Buscar
app.get("/users/:userId", async (req, res) => {
  const params = {
    TableName: USERS_TABLE,
    Key: { userId: req.params.userId },
  };
  try {
    const command = new GetCommand(params);
    const result = await docClient.send(command);
    if (result.Item) {
      res.json(result.Item);
    } else {
      res.status(404).json({ error: "User not found" });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to get user" });
  }
});

// GET USERS ...................................Listar
app.get("/users", async (req, res) => {
  try {
    const command = new ScanCommand({ TableName: USERS_TABLE });
    const result = await docClient.send(command);
    res.status(200).json(result.Items || []);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// UPDATE USER ...............................................Actualizar
app.put("/users/:userId", async (req, res) => {
  const { name, email } = req.body;

  const params = {
    TableName: USERS_TABLE,
    Key: { userId: req.params.userId },
    UpdateExpression: "set #name = :name, #email = :email",
    ExpressionAttributeNames: {
      "#name": "name",
      "#email": "email",
    },
    ExpressionAttributeValues: {
      ":name": name,
      ":email": email,
    },
    ReturnValues: "ALL_NEW",
  };

  try {
    const command = new UpdateCommand(params);
    const result = await docClient.send(command);
    res.json({ message: "User updated", user: result.Attributes });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update user" });
  }
});

// DELETE USER ...............................................Eliminar
app.delete("/users/:userId", async (req, res) => {
  const params = {
    TableName: USERS_TABLE,
    Key: { userId: req.params.userId },
  };

  try {
    const command = new DeleteCommand(params);
    await docClient.send(command);
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to delete user" });
  }
});

// ------------------------- 404 Middleware -----------------------------
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Export handler for AWS Lambda
exports.handler = serverless(app);
