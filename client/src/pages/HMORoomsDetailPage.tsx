import { useState, useEffect } from 'react';
import { useParams,useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Container, Row, Card, Badge, Button} from 'react-bootstrap';
import { contractLabel } from '../utils/labelcleaner';
import { tagLabels } from '../utils/labelcleaner';

type hmoroom = {
  id: number;
  user_id: number;
  title: string;
  username: string;
  listing_type: string;
  contract_type: string;
  description: string;
  price_pcm: string;
  address: string;
  bedrooms: number;
  move_in_date: string;
  move_out_date: string;
  en_suite: boolean;
  parking: boolean;
  outdoor_space: boolean;
  kitchen_length_m : number;
  kitchen_width_m : number;
  bedroom_length_m : number;
  bedroom_width_m : number;
  house_rules : string;
  accepts_pets  : boolean;
  accepts_benefits  : boolean
  legislation_declared  : boolean;
  tags: string[];
  bio: string;
  gender: string;
  budget_min: string;
  budget_max: string;
  shift_pattern: string;
  has_car: boolean;
};

export default function HMOroomsDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [hmoroom, sethmoroom] = useState<hmoroom | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    axios
      .get<{ status: string; data: hmoroom }>(`/api/hmorooms/${id}`)
      .then((res) => sethmoroom(res.data.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);


  if (loading) return <Container ><h1>Loading</h1></Container>;
  if (error) return <Container>{error}</Container>;
  if (!hmoroom) return <Container>No HMO Rooms Found</Container>;
return (
     <Container>
      <Row >
       
    <Card className="h-100 p-2">
  <Card.Body>
          <Button href='/hmorooms' className="m-2" variant="primary" size="sm"> Back to HMO Rooms</Button>
    <Card.Title className="text-center">{hmoroom.title}</Card.Title>
    <Card.Subtitle >
      £{hmoroom.price_pcm} pcm
    </Card.Subtitle>
    <Card.Text>
      {contractLabel(hmoroom.contract_type)} - {hmoroom.bedrooms} bed
       <br/> {hmoroom.address}

       <br/>{new Date(hmoroom.move_in_date).toLocaleDateString('en-GB')} - {new Date(hmoroom.move_out_date).toLocaleDateString('en-GB')}
 <br/>
       <br/> {hmoroom.en_suite}
  <h5>About the household</h5>
          <p>{hmoroom.bio}</p>
          
         
              Household budget: £{hmoroom.budget_min} – £{hmoroom.budget_max}
             <br/> <br/>
          
          <h5>Details</h5>
            <ul>
              <li><strong>Gender of household - {hmoroom.gender}</strong></li>
            <li> Kitchen: Length {hmoroom.kitchen_length_m} m x Width { hmoroom.kitchen_width_m} m</li>
      <li> Bedroom: Length {hmoroom.bedroom_length_m} m x Width { hmoroom.bedroom_width_m} m</li>
            <li>Contract: {contractLabel(hmoroom.contract_type)}</li>
            <li>Bedrooms: {hmoroom.bedrooms}</li>
            <li>En-suite: {hmoroom.en_suite ? 'Yes' : 'No'}</li>
            <li>Parking: {hmoroom.parking ? 'Yes' : 'No'}</li>
            <li>Outdoor space: {hmoroom.outdoor_space ? 'Yes' : 'No'}</li>
            <li>Accepts pets: {hmoroom.accepts_pets ? 'Yes' : 'No'}</li>
            <li>Accepts benefits: {hmoroom.accepts_benefits ? 'Yes' : 'No'}</li>
            <li>Legislation declared: {hmoroom.legislation_declared ? 'Yes' : 'No'}</li>
          </ul>
          </Card.Text>
         About the household:
              <Card.Subtitle >
                {hmoroom.bio}
              </Card.Subtitle>
              <Card.Text>
              
                {hmoroom.shift_pattern}
                    </Card.Text>
    <div>
      {hmoroom.tags.map((tag) => (
              <Badge key={tag} bg="primary" className="me-1">{tagLabels(tag)}</Badge>
            ))}

    </div> <Button onClick={async () => {
              try {
                const res = await axios.post('/api/chats', {
                  created_by: 1,
                  invite_user_id: hmoroom.user_id,  
                  listing_id: hmoroom.id,
                  chat_name: `Query about ${hmoroom.title}`,});
                const newChatId = res.data.data.id;
                navigate(`/chats/${newChatId}`);
              } catch (err) {
                console.error('Failed to create chat:', err);}
            }}
          >
            Enquire about this room
          </Button><br />
    <Card.Text className="small text-muted">
      Advertised by {hmoroom.username}
    </Card.Text>
  </Card.Body>
  
</Card>

</Row>
</Container>
  )}
