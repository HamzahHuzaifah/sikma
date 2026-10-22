const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TagihanSantriExclusion = sequelize.define('TagihanSantriExclusion', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  santriId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  tagihanId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  alasan: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  freezeTableName: true
});

module.exports = TagihanSantriExclusion;
