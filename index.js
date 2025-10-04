const express = require("express");
const cors = require("cors");
require("dotenv").config();
const app = express();
const PORT = process.env.PORT || 5000;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');


//middlewares
app.use(cors());
app.use(express.json());


//mongodb connection
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.gjodol2.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    const sportsCollectoin = client.db("aiubSportsDB").collection("sports");
    const applicationCollection = client.db("sportsApplicantDB").collection("applications");

    app.get("/sports", async (req, res) => {
      //best way 
      // const email=req.query.email;
      // const query={}
      // if(email){
      //   query.reqruter=email;
      // }

      const cursor = sportsCollectoin.find();
      const result = await cursor.toArray();
      res.send(result);
    });
    //could be done but should not be done
    app.get('/sportsbyemail', async (req, res) => {
      const email = req.query.email;
      const query = { reqruter: email }
      const result = await sportsCollectoin.find(query).toArray();
      res.send(result)

    })




    //Job application post related apis --POST
    app.post("/applications", async (req, res) => {
      const application = req.body;
      if (application.sportId) {
        application.sportId = new ObjectId(application.sportId);
      }
      try {
        const result = await applicationCollection.insertOne(application);
        res.status(201).send({ success: true, message: "Application submitted!", data: result });
      } catch (error) {
        console.error(error);
        res.status(500).send({ success: false, message: "Failed to submit application" });
      }
    });

    //GET api for fetching all applications
    app.get("/applications", async (req, res) => {
      const email = req.query.email;
      const query = {
        email: email
      };
      const result = await applicationCollection.find(query).toArray()
      //find jobs by email
      for (const application of result) {
        const sportId = application.sportId;
        const sportQuery = { _id: new ObjectId(sportId) }
        const sport = await sportsCollectoin.findOne(sportQuery);
        application.team = sport.team
        application.title = sport.title
      }



      res.send(result);
    });



    // POST route to add a new sport position
    app.post("/sports", async (req, res) => {
      try {
        const newPosition = req.body;
        const result = await sportsCollectoin.insertOne(newPosition);
        res.status(201).send({ success: true, message: "Position added!", data: result });
      } catch (error) {
        console.error(error);
        res.status(500).send({ success: false, message: "Failed to add position" });
      }
    });

    // GET route to fetch a single sport position by ID
    app.get("/sports/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await sportsCollectoin.findOne(query);
      res.send(result);
    });

    // DELETE a single application by _id
    app.delete("/applications/:id", async (req, res) => {
      const id = req.params.id;

      if (!id) {
        return res.status(400).send({ success: false, message: "Application ID is required" });
      }

      try {
        const result = await applicationCollection.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
          return res.status(404).send({ success: false, message: "Application not found" });
        }

        res.send({ success: true, message: "Application deleted successfully" });
      } catch (error) {
        console.error(error);
        res.status(500).send({ success: false, message: "Failed to delete application" });
      }
    });


    // Get applicants by Sport ID
    app.get("/applications/bySport/:sportId", async (req, res) => {
      const sportId = req.params.sportId;

      try {
        const applicants = await applicationCollection.find({ sportId: new ObjectId(sportId) }).toArray();

        // Add sport info (team, title) to each applicant
        const sport = await sportsCollectoin.findOne({ _id: new ObjectId(sportId) });

        const result = applicants.map(applicant => ({
          name: applicant.name,
          email: applicant.email,
          phone: applicant.phone,
          teams_id: applicant.teams_id,
          team: sport?.team || "N/A"
        }));

        res.send({
          totalApplicants: result.length,
          applicants: result
        });
      } catch (error) {
        console.error(error);
        res.status(500).send({ success: false, message: "Failed to fetch applicants" });
      }
    });



    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);



app.get("/", (req, res) => {
  res.send("server is running!");
});


app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
//aiubSports
//88uh4SMeZvzxRRtn