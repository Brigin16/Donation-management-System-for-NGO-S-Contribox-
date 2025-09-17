import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Box,
    Button,
    Card,
    CardContent,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    Grid,
    InputLabel,
    MenuItem,
    Select,
    TextField,
    Typography,
    IconButton,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    TableSortLabel
} from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';

const CampaignManagement = () => {
    const [campaigns, setCampaigns] = useState([]);
    const [open, setOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [selectedCampaign, setSelectedCampaign] = useState(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        goal_amount: '',
        start_date: null,
        end_date: null,
        status: 'active',
        type: 'fundraising'
    });

    // Filter states
    const [filters, setFilters] = useState({
        status: '',
        type: '',
        startDate: null,
        endDate: null,
        sortBy: 'created_at',
        sortOrder: 'DESC',
        search: ''
    });

    const campaignTypes = [
        { value: 'fundraising', label: 'Fundraising' },
        { value: 'awareness', label: 'Awareness' },
        { value: 'advocacy', label: 'Advocacy' },
        { value: 'community', label: 'Community Building' }
    ];

    const campaignStatuses = [
        { value: 'active', label: 'Active' },
        { value: 'completed', label: 'Completed' },
        { value: 'cancelled', label: 'Cancelled' },
        { value: 'planned', label: 'Planned' }
    ];

    useEffect(() => {
        fetchCampaigns();
    }, [filters]);

    const fetchCampaigns = async () => {
        try {
            const queryParams = new URLSearchParams();
            if (filters.status) queryParams.append('status', filters.status);
            if (filters.type) queryParams.append('type', filters.type);
            if (filters.startDate) queryParams.append('startDate', filters.startDate.toISOString());
            if (filters.endDate) queryParams.append('endDate', filters.endDate.toISOString());
            if (filters.search) queryParams.append('search', filters.search);
            queryParams.append('sortBy', filters.sortBy);
            queryParams.append('sortOrder', filters.sortOrder);

            const response = await axios.get(`/api/campaigns?${queryParams.toString()}`);
            setCampaigns(response.data);
        } catch (error) {
            console.error('Error fetching campaigns:', error);
        }
    };

    const handleFilterChange = (field, value) => {
        setFilters(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSort = (field) => {
        setFilters(prev => ({
            ...prev,
            sortBy: field,
            sortOrder: prev.sortBy === field && prev.sortOrder === 'ASC' ? 'DESC' : 'ASC'
        }));
    };

    const handleSubmit = async () => {
        try {
            if (editMode) {
                await axios.put(`/api/campaigns/${selectedCampaign.id}`, formData);
            } else {
                await axios.post('/api/campaigns', formData);
            }
            setOpen(false);
            fetchCampaigns();
        } catch (error) {
            console.error('Error saving campaign:', error);
        }
    };

    const handleEdit = (campaign) => {
        setSelectedCampaign(campaign);
        setFormData({
            title: campaign.title,
            description: campaign.description,
            goal_amount: campaign.goal_amount,
            start_date: new Date(campaign.start_date),
            end_date: new Date(campaign.end_date),
            status: campaign.status,
            type: campaign.type
        });
        setEditMode(true);
        setOpen(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this campaign?')) {
            try {
                await axios.delete(`/api/campaigns/${id}`);
                fetchCampaigns();
            } catch (error) {
                console.error('Error deleting campaign:', error);
            }
        }
    };

    return (
        <Box sx={{ p: 3 }}>
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h4">Campaign Management</Typography>
                <Button variant="contained" color="primary" onClick={() => {
                    setEditMode(false);
                    setFormData({
                        title: '',
                        description: '',
                        goal_amount: '',
                        start_date: null,
                        end_date: null,
                        status: 'active',
                        type: 'fundraising'
                    });
                    setOpen(true);
                }}>
                    Add New Campaign
                </Button>
            </Box>

            {/* Filters */}
            <Card sx={{ mb: 3 }}>
                <CardContent>
                    <Grid container spacing={2}>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Search Campaigns"
                                value={filters.search}
                                onChange={(e) => handleFilterChange('search', e.target.value)}
                                placeholder="Search by title or description"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                            <FormControl fullWidth>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={filters.status}
                                    onChange={(e) => handleFilterChange('status', e.target.value)}
                                    label="Status"
                                >
                                    <MenuItem value="">All</MenuItem>
                                    {campaignStatuses.map(status => (
                                        <MenuItem key={status.value} value={status.value}>
                                            {status.label}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                            <FormControl fullWidth>
                                <InputLabel>Type</InputLabel>
                                <Select
                                    value={filters.type}
                                    onChange={(e) => handleFilterChange('type', e.target.value)}
                                    label="Type"
                                >
                                    <MenuItem value="">All</MenuItem>
                                    {campaignTypes.map(type => (
                                        <MenuItem key={type.value} value={type.value}>
                                            {type.label}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                            <LocalizationProvider dateAdapter={AdapterDateFns}>
                                <DatePicker
                                    label="Start Date"
                                    value={filters.startDate}
                                    onChange={(date) => handleFilterChange('startDate', date)}
                                    renderInput={(params) => <TextField {...params} fullWidth />}
                                />
                            </LocalizationProvider>
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                            <LocalizationProvider dateAdapter={AdapterDateFns}>
                                <DatePicker
                                    label="End Date"
                                    value={filters.endDate}
                                    onChange={(date) => handleFilterChange('endDate', date)}
                                    renderInput={(params) => <TextField {...params} fullWidth />}
                                />
                            </LocalizationProvider>
                        </Grid>
                    </Grid>
                </CardContent>
            </Card>

            {/* Campaigns Table */}
            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>
                                <TableSortLabel
                                    active={filters.sortBy === 'title'}
                                    direction={filters.sortBy === 'title' ? filters.sortOrder.toLowerCase() : 'asc'}
                                    onClick={() => handleSort('title')}
                                >
                                    Title
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>Type</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={filters.sortBy === 'start_date'}
                                    direction={filters.sortBy === 'start_date' ? filters.sortOrder.toLowerCase() : 'asc'}
                                    onClick={() => handleSort('start_date')}
                                >
                                    Start Date
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={filters.sortBy === 'end_date'}
                                    direction={filters.sortBy === 'end_date' ? filters.sortOrder.toLowerCase() : 'asc'}
                                    onClick={() => handleSort('end_date')}
                                >
                                    End Date
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={filters.sortBy === 'goal_amount'}
                                    direction={filters.sortBy === 'goal_amount' ? filters.sortOrder.toLowerCase() : 'asc'}
                                    onClick={() => handleSort('goal_amount')}
                                >
                                    Goal Amount
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>
                                <TableSortLabel
                                    active={filters.sortBy === 'total_amount'}
                                    direction={filters.sortBy === 'total_amount' ? filters.sortOrder.toLowerCase() : 'asc'}
                                    onClick={() => handleSort('total_amount')}
                                >
                                    Total Raised
                                </TableSortLabel>
                            </TableCell>
                            <TableCell>Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {campaigns.map((campaign) => (
                            <TableRow key={campaign.id}>
                                <TableCell>{campaign.title}</TableCell>
                                <TableCell>{campaign.type}</TableCell>
                                <TableCell>{campaign.status}</TableCell>
                                <TableCell>{new Date(campaign.start_date).toLocaleDateString()}</TableCell>
                                <TableCell>{new Date(campaign.end_date).toLocaleDateString()}</TableCell>
                                <TableCell>${campaign.goal_amount}</TableCell>
                                <TableCell>${campaign.total_amount || 0}</TableCell>
                                <TableCell>
                                    <IconButton onClick={() => handleEdit(campaign)}>
                                        <EditIcon />
                                    </IconButton>
                                    <IconButton onClick={() => handleDelete(campaign.id)}>
                                        <DeleteIcon />
                                    </IconButton>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Campaign Form Dialog */}
            <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
                <DialogTitle>{editMode ? 'Edit Campaign' : 'Add New Campaign'}</DialogTitle>
                <DialogContent>
                    <Box sx={{ mt: 2 }}>
                        <Grid container spacing={2}>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Title"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    multiline
                                    rows={4}
                                    label="Description"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    type="number"
                                    label="Goal Amount"
                                    value={formData.goal_amount}
                                    onChange={(e) => setFormData({ ...formData, goal_amount: e.target.value })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Type</InputLabel>
                                    <Select
                                        value={formData.type}
                                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                        label="Type"
                                    >
                                        {campaignTypes.map(type => (
                                            <MenuItem key={type.value} value={type.value}>
                                                {type.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Status</InputLabel>
                                    <Select
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                        label="Status"
                                    >
                                        {campaignStatuses.map(status => (
                                            <MenuItem key={status.value} value={status.value}>
                                                {status.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <LocalizationProvider dateAdapter={AdapterDateFns}>
                                    <DatePicker
                                        label="Start Date"
                                        value={formData.start_date}
                                        onChange={(date) => setFormData({ ...formData, start_date: date })}
                                        renderInput={(params) => <TextField {...params} fullWidth />}
                                    />
                                </LocalizationProvider>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <LocalizationProvider dateAdapter={AdapterDateFns}>
                                    <DatePicker
                                        label="End Date"
                                        value={formData.end_date}
                                        onChange={(date) => setFormData({ ...formData, end_date: date })}
                                        renderInput={(params) => <TextField {...params} fullWidth />}
                                    />
                                </LocalizationProvider>
                            </Grid>
                        </Grid>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpen(false)}>Cancel</Button>
                    <Button onClick={handleSubmit} variant="contained" color="primary">
                        {editMode ? 'Update' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default CampaignManagement; 