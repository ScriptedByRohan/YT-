/**
 * DEV-ONLY in-memory store used when MongoDB is unavailable.
 * It mimics a tiny subset of Mongoose so the app boots and basic flows work
 * without a database. Data is lost on restart. NOT for production.
 */
const collections = new Map();

function makeId() {
  return 'mem_' + Math.random().toString(36).slice(2, 12);
}

class Doc {
  constructor(model, data) {
    Object.assign(this, data);
    if (!this._id) this._id = makeId();
    if (!this.createdAt) this.createdAt = new Date();
    model._store.set(this._id, this);
    model._index.push(this._id);
  }
  async save() {
    this.updatedAt = new Date();
    return this;
  }
  async remove() {
    this.constructor._store.delete(this._id);
    this.constructor._index = this.constructor._index.filter((i) => i !== this._id);
    return this;
  }
  toObject() {
    return { ...this };
  }
  toJSON() {
    return { ...this };
  }
}

class Model {
  constructor(name, schema) {
    this.modelName = name;
    this._store = new Map();
    this._index = [];
    this._schema = schema;
    Model.registry[name] = this;
  }
  static registry = {};
  new(data) {
    return new Doc(this, data);
  }
  async find(filter = {}) {
    const all = [...this._store.values()];
    const matched = all.filter((d) => matchFilter(d, filter));
    return {
      sort: (s) => ({ limit: (l) => matched.slice(0, l), exec: async () => matched }),
      limit: (l) => ({ exec: async () => matched.slice(0, l) }),
      exec: async () => matched,
    };
  }
  async findOne(filter = {}) {
    const all = [...this._store.values()];
    return all.find((d) => matchFilter(d, filter)) || null;
  }
  async findById(id) {
    return this._store.get(id) || null;
  }
  async findOneAndUpdate(filter, update, opts = {}) {
    let doc = await this.findOne(filter);
    if (!doc) {
      if (opts.upsert) {
        const data = { ...flattenFilter(filter), ...update.$set, ...update };
        doc = this.new(data);
      } else return null;
    } else {
      Object.assign(doc, update.$set || {}, update);
    }
    return doc;
  }
  async findByIdAndDelete(id) {
    const doc = this._store.get(id);
    if (doc) this._store.delete(id);
    return doc;
  }
  async deleteMany(filter = {}) {
    const all = [...this._store.values()];
    all.forEach((d) => {
      if (matchFilter(d, filter)) this._store.delete(d._id);
    });
    return { deletedCount: all.length };
  }
  async countDocuments(filter = {}) {
    const all = [...this._store.values()];
    return all.filter((d) => matchFilter(d, filter)).length;
  }
}

function matchFilter(doc, filter = {}) {
  return Object.entries(filter).every(([k, v]) => {
    if (k === '_id') return String(doc._id) === String(v);
    return doc[k] === v;
  });
}
function flattenFilter(filter = {}) {
  const out = {};
  Object.entries(filter).forEach(([k, v]) => (out[k] = v));
  return out;
}

export function installInMemoryStore(mongoose) {
  // Patch model() so importing models works even without a real DB.
  const orig = mongoose.model.bind(mongoose);
  mongoose.model = function (name, schema, ...rest) {
    if (Model.registry[name]) return Model.registry[name];
    if (schema) return new Model(name, schema);
    return orig(name, schema, ...rest);
  };
}
