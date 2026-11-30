
const Form = require('../models/Form');
const Response = require('../models/Response');

// 1. CREATE a new form
const createForm = async (req, res) => {
  try {
    const newForm = new Form({
      ...req.body,
      userId: req.user.id
    });

    const savedForm = await newForm.save();

    res.status(201).json({
      message: 'Form saved successfully',
      form: savedForm
    });

  } catch (error) {
    console.error('Error saving form:', error);
    res.status(500).json({
      error: 'Failed to save form'
    });
  }
};


// 2. GET ALL forms
const getAllForms = async (req, res) => {
  try {
    const forms = await Form.find({
      userId: req.user.id
    }).select('title createdAt isActive');

    res.status(200).json(forms);

  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch forms'
    });
  }
};

const getFormForEditing = async (req, res) => {
  try {
    const form = await Form.findOne({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!form) {
      return res.status(404).json({
        error: 'Form not found'
      });
    }

    res.status(200).json(form);
  } catch (error) {
    console.error('Error fetching form for editing:', error);
    res.status(500).json({
      error: 'Failed to fetch form details'
    });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const forms = await Form.find({
      userId: req.user.id
    }).select('_id').lean();
    const formIds = forms.map((form) => form._id);
    const totalResponses = formIds.length
      ? await Response.countDocuments({ formId: { $in: formIds } })
      : 0;

    res.status(200).json({
      averageResponses: forms.length ? totalResponses / forms.length : 0
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({
      error: 'Failed to fetch dashboard stats'
    });
  }
};


// 3. GET A SINGLE form by ID (PUBLIC)
const getFormById = async (req, res) => {
  try {
    const form = await Form.findById(req.params.id);

    if (!form) {
      return res.status(404).json({
        error: 'Form not found'
      });
    }

    if (form.isActive === false) {
      return res.status(410).json({
        error: 'This form is inactive'
      });
    }

    res.status(200).json(form);

  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch form details'
    });
  }
};


// 4. DELETE a form
const deleteForm = async (req, res) => {
  try {
    const deletedForm = await Form.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!deletedForm) {
      return res.status(404).json({
        error: 'Form not found or unauthorized'
      });
    }

    res.status(200).json({
      message: 'Form deleted successfully'
    });

  } catch (error) {
    res.status(500).json({
      error: 'Failed to delete form'
    });
  }
};


// 5. UPDATE an existing form
const updateForm = async (req, res) => {
  try {
    const updatedForm = await Form.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.id
      },
      req.body,
      {
        returnDocument: 'after'
      }
    );

    if (!updatedForm) {
      return res.status(404).json({
        error: 'Form not found or unauthorized'
      });
    }

    res.status(200).json({
      message: 'Form updated successfully',
      form: updatedForm
    });

  } catch (error) {
    console.error('Error updating form:', error);
    res.status(500).json({
      error: 'Failed to update form'
    });
  }
};


// Export all controller functions
module.exports = {
  createForm,
  getAllForms,
  getFormForEditing,
  getDashboardStats,
  getFormById,
  deleteForm,
  updateForm
};
